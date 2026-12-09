# Web License Activation Setup

This feature adds a PIN-gated customer web app and a separate administrator page at `/admin`.

## Required Render configuration

1. Create a Render PostgreSQL database (free availability and retention depend on the current Render plan).
2. Add the database's **internal** connection string to the web service as `DATABASE_URL`.
3. Add `LICENSE_SECRET`: a randomly generated secret with at least 32 characters. Keep it private.
4. Add `LICENSE_ADMIN_PASSWORD`: a strong, unique admin password. Keep it private.
5. Optional: set `DATABASE_SSL=false` only for a trusted local database. Leave unset on Render.
6. Deploy the feature branch after the database and secrets are configured.

Do not put these values in GitHub, frontend code, or this file.

## URLs

- Customer app: the normal service URL. A new browser profile requires a PIN.
- Admin: `https://YOUR-SERVICE.onrender.com/admin`

## Behaviour

- Each PIN is unique and supports at most two registered browser profiles.
- PINs are stored as HMAC hashes; the full PIN is returned only once at creation.
- Admin can create, revoke/reactivate, extend expiry, and reset registered devices.
- Online verification is performed when the customer app loads.
- A previously verified browser may continue for up to 72 hours when the network/server is unreachable. Explicit revoked/expired responses always lock the app.
- Device counting is per browser profile, not a guaranteed physical-device identity. Clearing browser storage or using a different browser can consume another slot; use Admin > Reset devices to recover slots.
- The 72-hour offline allowance is a convenience, not tamper-proof DRM. Web clients cannot enforce offline restrictions against a determined user who modifies local browser data.

## Database

Do not use Render's Free Postgres for a permanent customer license store: Render documents that Free Postgres expires after 30 days, has a 1 GB cap, and has no backups. Use a durable managed PostgreSQL plan or a free provider whose current terms meet your retention needs. Render's current limits are documented at https://render.com/docs/free.

The server creates `app_licenses` and `app_license_devices` automatically on first use. Keep regular database backups.

## Security notes

- Use HTTPS (Render provides it).
- Use a strong unique admin password and a random 32+ character LICENSE_SECRET.
- Admin session cookie is HttpOnly and SameSite=Strict; login is rate-limited in-process.
- Rotate secrets only with a planned migration; changing LICENSE_SECRET invalidates existing PIN hashes and sessions.
