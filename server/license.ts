import type { Express, Request, Response, NextFunction } from 'express';
import { Pool, type PoolClient } from 'pg';
import dotenv from 'dotenv';

dotenv.config();
import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

const DATABASE_URL = process.env.DATABASE_URL;
const LICENSE_SECRET = process.env.LICENSE_SECRET || '';
const ADMIN_PASSWORD = process.env.LICENSE_ADMIN_PASSWORD || '';
const OFFLINE_GRACE_MS = 72 * 60 * 60 * 1000;
let pool: Pool | null = null;
if (DATABASE_URL) {
  try {
    pool = new Pool({
      connectionString: DATABASE_URL,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
    });
  } catch (err) {
    console.warn('[AI Studio] PostgreSQL not connected — using preview fallback.', err);
    pool = null;
  }
}

export function isLicenseConfigured(): boolean {
  return Boolean(pool && LICENSE_SECRET.length >= 32 && ADMIN_PASSWORD);
}

let previewWarningLogged = false;
function logPreviewModeOnce(): void {
  if (!previewWarningLogged) {
    previewWarningLogged = true;
    console.warn(
      '[AI Studio] License database/secrets not configured (DATABASE_URL, LICENSE_SECRET, LICENSE_ADMIN_PASSWORD) — running in preview mode.'
    );
  }
}

let schemaReady: Promise<void> | null = null;

function ensureConfigured(res: Response): boolean {
  if (!isLicenseConfigured()) {
    res.status(503).json({
      error: 'License service is not configured. Set DATABASE_URL, LICENSE_SECRET (32+ characters), and LICENSE_ADMIN_PASSWORD on the server.',
      code: 'LICENSE_NOT_CONFIGURED',
    });
    return false;
  }
  return true;
}

async function ensureSchema(): Promise<void> {
  if (!pool) throw new Error('DATABASE_URL is not configured.');
  if (!schemaReady) {
    schemaReady = pool.query(`
      CREATE TABLE IF NOT EXISTS app_licenses (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        pin_hash TEXT NOT NULL UNIQUE,
        pin_last4 TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
        expires_at TIMESTAMPTZ NOT NULL,
        max_devices INTEGER NOT NULL DEFAULT 2 CHECK (max_devices BETWEEN 1 AND 2),
        note TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS app_license_devices (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        license_id UUID NOT NULL REFERENCES app_licenses(id) ON DELETE CASCADE,
        device_hash TEXT NOT NULL,
        session_hash TEXT NOT NULL,
        activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (license_id, device_hash)
      );
      CREATE INDEX IF NOT EXISTS app_license_devices_session_idx ON app_license_devices(session_hash);
      CREATE INDEX IF NOT EXISTS app_licenses_status_expiry_idx ON app_licenses(status, expires_at);
    `).then(() => undefined).catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

function hmac(value: string): string {
  return createHmac('sha256', LICENSE_SECRET).update(value).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function normalizePin(pin: unknown): string {
  return typeof pin === 'string' ? pin.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
}

function makePin(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(12);
  const raw = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
  return raw.match(/.{1,4}/g)!.join('-');
}

function makeToken(): string {
  return randomBytes(32).toString('base64url');
}

function adminToken(payload: { exp: number }): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return body + '.' + hmac('admin:' + body);
}

function validAdminToken(token: string): boolean {
  const [body, signature] = token.split('.');
  if (!body || !signature || !safeEqual(signature, hmac('admin:' + body))) return false;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as { exp?: number };
    return typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

function getCookie(req: Request, name: string): string {
  const raw = req.headers.cookie || '';
  const entry = raw.split(';').map((part) => part.trim()).find((part) => part.startsWith(name + '='));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : '';
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = getCookie(req, 'studio_admin');
  if (!token || !validAdminToken(token)) {
    res.status(401).json({ error: 'Admin login required.' });
    return;
  }
  next();
}

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function allowLogin(req: Request): boolean {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const current = loginAttempts.get(key);
  if (!current || current.resetAt < now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (current.count >= 8) return false;
  current.count += 1;
  return true;
}

function parseExpiry(value: unknown): Date | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T23:59:59.999Z');
  return Number.isNaN(date.getTime()) || date.getTime() <= Date.now() ? null : date;
}

async function withLicenseTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  if (!pool) throw new Error('License database is unavailable.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}


/**
 * Protects paid app data endpoints with the same opaque session token issued
 * during PIN activation. The token is never accepted from a query parameter.
 */
export async function requireActiveLicense(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!isLicenseConfigured()) {
    logPreviewModeOnce();
    next();
    return;
  }
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token || token.length > 200) {
    res.status(401).json({ error: 'A valid app license is required.', code: 'LICENSE_REQUIRED' });
    return;
  }
  try {
    await ensureSchema();
    const result = await pool!.query(
      `SELECT l.status, l.expires_at
       FROM app_license_devices d
       JOIN app_licenses l ON l.id = d.license_id
       WHERE d.session_hash = $1
       LIMIT 1`,
      [hmac('session:' + token)]
    );
    const license = result.rows[0];
    if (!license || license.status !== 'active') {
      res.status(403).json({ error: 'This license is no longer active.', code: 'REVOKED' });
      return;
    }
    if (new Date(license.expires_at).getTime() <= Date.now()) {
      res.status(403).json({ error: 'Your license has expired.', code: 'EXPIRED' });
      return;
    }
    next();
  } catch (error) {
    console.error('Protected license check failed:', error);
    res.status(503).json({ error: 'License verification is temporarily unavailable.' });
  }
}

export function registerLicenseRoutes(app: Express): void {
  app.get('/api/license/health', async (_req, res) => {
    if (!isLicenseConfigured()) {
      logPreviewModeOnce();
      res.json({
        configured: false,
        previewMode: true,
        status: 'ok',
        offlineGraceHours: 72,
        maxDevices: 2,
      });
      return;
    }
    try {
      await ensureSchema();
      await pool!.query('SELECT 1');
      res.json({ configured: true, status: 'ok', offlineGraceHours: 72, maxDevices: 2 });
    } catch {
      res.status(503).json({ configured: false, error: 'License database is unavailable.' });
    }
  });

  app.post('/api/license/activate', async (req, res) => {
    if (!ensureConfigured(res)) return;
    const pin = normalizePin(req.body?.pin);
    const deviceId = typeof req.body?.deviceId === 'string' ? req.body.deviceId : '';
    if (pin.length !== 12 || !/^[A-Z0-9]{12}$/.test(pin) || deviceId.length < 16 || deviceId.length > 160) {
      res.status(400).json({ error: 'Enter a valid activation PIN and device identifier.' });
      return;
    }
    try {
      await ensureSchema();
      const result = await withLicenseTransaction(async (client) => {
        const licenseResult = await client.query(
          'SELECT * FROM app_licenses WHERE pin_hash = $1 FOR UPDATE',
          [hmac('pin:' + pin)]
        );
        const license = licenseResult.rows[0];
        if (!license || license.status !== 'active') return { error: 'This PIN is invalid or deactivated.', status: 403 };
        if (new Date(license.expires_at).getTime() <= Date.now()) return { error: 'This PIN has expired. Contact the app provider to renew it.', status: 403 };

        const deviceHash = hmac('device:' + deviceId);
        const existing = await client.query(
          'SELECT id FROM app_license_devices WHERE license_id = $1 AND device_hash = $2',
          [license.id, deviceHash]
        );
        if ((existing.rowCount ?? 0) === 0) {
          const count = await client.query(
            'SELECT COUNT(*)::int AS count FROM app_license_devices WHERE license_id = $1',
            [license.id]
          );
          if ((count.rows[0]?.count ?? 0) >= license.max_devices) {
            return { error: 'This PIN is already active on the maximum 2 devices. Contact the app provider if you changed your device.', status: 409 };
          }
        }
        const session = makeToken();
        const sessionHash = hmac('session:' + session);
        await client.query(
          `INSERT INTO app_license_devices (license_id, device_hash, session_hash, last_verified_at)
           VALUES ($1, $2, $3, NOW())
           ON CONFLICT (license_id, device_hash)
           DO UPDATE SET session_hash = EXCLUDED.session_hash, last_verified_at = NOW()`,
          [license.id, deviceHash, sessionHash]
        );
        return {
          session,
          expiresAt: new Date(license.expires_at).toISOString(),
          maxDevices: license.max_devices,
        };
      });
      if ('error' in result) {
        res.status(result.status ?? 403).json({ error: result.error });
        return;
      }
      res.json({ success: true, sessionToken: result.session, expiresAt: result.expiresAt, maxDevices: result.maxDevices, verifiedAt: new Date().toISOString() });
    } catch (error) {
      console.error('License activation failed:', error);
      res.status(503).json({ error: 'Activation is temporarily unavailable. Please try again.' });
    }
  });

  app.post('/api/license/verify', async (req, res) => {
    if (!isLicenseConfigured()) {
      logPreviewModeOnce();
      res.json({
        active: true,
        previewMode: true,
        verifiedAt: new Date().toISOString(),
        offlineGraceHours: 72,
      });
      return;
    }
    const token = typeof req.body?.sessionToken === 'string' ? req.body.sessionToken : '';
    if (!token || token.length > 200) {
      res.status(401).json({ error: 'License session is missing. Enter your PIN again.' });
      return;
    }
    try {
      await ensureSchema();
      const result = await pool!.query(
        `SELECT l.id, l.status, l.expires_at, l.max_devices
         FROM app_license_devices d JOIN app_licenses l ON l.id = d.license_id
         WHERE d.session_hash = $1 LIMIT 1`,
        [hmac('session:' + token)]
      );
      const license = result.rows[0];
      if (!license || license.status !== 'active') {
        res.status(403).json({ active: false, code: 'REVOKED', error: 'This license is no longer active.' });
        return;
      }
      if (new Date(license.expires_at).getTime() <= Date.now()) {
        res.status(403).json({ active: false, code: 'EXPIRED', error: 'Your license has expired.' });
        return;
      }
      await pool!.query('UPDATE app_license_devices SET last_verified_at = NOW() WHERE session_hash = $1', [hmac('session:' + token)]);
      res.json({ active: true, expiresAt: new Date(license.expires_at).toISOString(), verifiedAt: new Date().toISOString(), offlineGraceHours: 72 });
    } catch (error) {
      console.error('License verification failed:', error);
      res.status(503).json({ error: 'License verification is temporarily unavailable.' });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    if (!ensureConfigured(res)) return;
    if (!allowLogin(req)) {
      res.status(429).json({ error: 'Too many login attempts. Try again in 15 minutes.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const expected = hmac('admin-password:' + ADMIN_PASSWORD);
    const supplied = hmac('admin-password:' + password);
    if (!safeEqual(expected, supplied)) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }
    const token = adminToken({ exp: Date.now() + 8 * 60 * 60 * 1000 });
    res.setHeader('Set-Cookie', `studio_admin=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=28800${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
    res.json({ success: true });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.setHeader('Set-Cookie', 'studio_admin=; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=0');
    res.json({ success: true });
  });

  app.get('/api/admin/me', requireAdmin, (_req, res) => res.json({ authenticated: true, testMode: process.env.LICENSE_TEST_MODE === 'true' }));

  app.get('/api/admin/licenses', requireAdmin, async (_req, res) => {
    if (!ensureConfigured(res)) return;
    try {
      await ensureSchema();
      const result = await pool!.query(
        `SELECT l.id, l.pin_last4, l.status, l.expires_at, l.max_devices, l.note, l.created_at,
          COUNT(d.id)::int AS device_count
         FROM app_licenses l LEFT JOIN app_license_devices d ON d.license_id = l.id
         GROUP BY l.id ORDER BY l.created_at DESC LIMIT 500`
      );
      res.json({ licenses: result.rows });
    } catch (error) {
      console.error('Admin license list failed:', error);
      res.status(503).json({ error: 'Could not load licenses.' });
    }
  });

  app.post('/api/admin/licenses', requireAdmin, async (req, res) => {
    if (!ensureConfigured(res)) return;
    const expiresAt = parseExpiry(req.body?.expiresAt);
    if (!expiresAt) {
      res.status(400).json({ error: 'Choose a future expiry date.' });
      return;
    }
    const count = Math.max(1, Math.min(50, Number.parseInt(String(req.body?.count ?? '1'), 10) || 1));
    const note = typeof req.body?.note === 'string' ? req.body.note.slice(0, 120) : '';
    try {
      await ensureSchema();
      const created = [];
      for (let i = 0; i < count; i += 1) {
        const pin = makePin();
        const result = await pool!.query(
          `INSERT INTO app_licenses (pin_hash, pin_last4, expires_at, max_devices, note)
           VALUES ($1, $2, $3, 2, $4) RETURNING id, expires_at, status`,
          [hmac('pin:' + pin.replace(/-/g, '')), pin.slice(-4), expiresAt.toISOString(), note]
        );
        created.push({ id: result.rows[0].id, pin, expiresAt: result.rows[0].expires_at, status: result.rows[0].status });
      }
      res.status(201).json({ licenses: created });
    } catch (error) {
      console.error('Admin license creation failed:', error);
      res.status(503).json({ error: 'Could not create PINs.' });
    }
  });

  app.patch('/api/admin/licenses/:id', requireAdmin, async (req, res) => {
    if (!ensureConfigured(res)) return;
    const { id } = req.params;
    const status = req.body?.status;
    const expiresAt = req.body?.expiresAt;
    try {
      await ensureSchema();
      if (status === 'active' || status === 'revoked') {
        await pool!.query('UPDATE app_licenses SET status = $1, updated_at = NOW() WHERE id = $2', [status, id]);
      } else if (typeof expiresAt === 'string') {
        const date = parseExpiry(expiresAt);
        if (!date) {
          res.status(400).json({ error: 'Choose a future expiry date.' });
          return;
        }
        await pool!.query('UPDATE app_licenses SET expires_at = $1, updated_at = NOW() WHERE id = $2', [date.toISOString(), id]);
      } else {
        res.status(400).json({ error: 'Unsupported license update.' });
        return;
      }
      res.json({ success: true });
    } catch (error) {
      console.error('Admin license update failed:', error);
      res.status(503).json({ error: 'Could not update this license.' });
    }
  });

  app.post('/api/admin/licenses/:id/test-expire', requireAdmin, async (req, res) => {
    if (process.env.LICENSE_TEST_MODE !== 'true') {
      res.status(404).json({ error: 'Not found.' });
      return;
    }
    if (!ensureConfigured(res)) return;
    try {
      await ensureSchema();
      const result = await pool!.query(
        `UPDATE app_licenses SET expires_at = NOW() - INTERVAL '1 minute', updated_at = NOW()
         WHERE id = $1 AND note ILIKE 'TEST%' RETURNING id`,
        [req.params.id]
      );
      if ((result.rowCount ?? 0) === 0) {
        res.status(404).json({ error: 'Only TEST licenses can be expired in test mode.' });
        return;
      }
      res.json({ success: true, expired: true });
    } catch (error) {
      console.error('Test expiry action failed:', error);
      res.status(503).json({ error: 'Could not expire this test license.' });
    }
  });

  app.delete('/api/admin/licenses/:id/devices', requireAdmin, async (req, res) => {
    if (!ensureConfigured(res)) return;
    try {
      await ensureSchema();
      await pool!.query('DELETE FROM app_license_devices WHERE license_id = $1', [req.params.id]);
      res.json({ success: true });
    } catch (error) {
      console.error('Admin device reset failed:', error);
      res.status(503).json({ error: 'Could not reset registered devices.' });
    }
  });
}
