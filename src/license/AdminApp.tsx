import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Check, Copy, KeyRound, LoaderCircle, LogOut, RefreshCw, Shield, Smartphone, XCircle } from 'lucide-react';

type License = { id: string; pin_last4: string; status: 'active' | 'revoked'; expires_at: string; max_devices: number; note: string; created_at: string; device_count: number };
type CreatedLicense = { id: string; pin: string; expiresAt: string; status: string };

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { credentials: 'same-origin', ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data as T;
}

const dateInput = (date: Date) => {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
};

export default function AdminApp() {
  const [authenticated, setAuthenticated] = useState(false);
  const [testMode, setTestMode] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [licenses, setLicenses] = useState<License[]>([]);
  const [expiry, setExpiry] = useState(dateInput(new Date(Date.now() + 30 * 86400000)));
  const [count, setCount] = useState('1');
  const [note, setNote] = useState('');
  const [created, setCreated] = useState<CreatedLicense[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const result = await request<{ licenses: License[] }>('/api/admin/licenses');
    setLicenses(result.licenses);
  }, []);

  useEffect(() => {
    request<{ testMode?: boolean }>('/api/admin/me').then((result) => { setAuthenticated(true); setTestMode(result.testMode === true); return load(); }).catch(() => setAuthenticated(false)).finally(() => setChecking(false));
  }, [load]);

  const login = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try { await request('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) }); const me = await request<{ testMode?: boolean }>('/api/admin/me'); setTestMode(me.testMode === true); setAuthenticated(true); setPassword(''); await load(); }
    catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage(''); setCreated([]);
    try {
      const result = await request<{ licenses: CreatedLicense[] }>('/api/admin/licenses', { method: 'POST', body: JSON.stringify({ expiresAt: expiry, count, note }) });
      setCreated(result.licenses); await load();
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  };

  const update = async (id: string, body: object) => {
    try { await request('/api/admin/licenses/' + id, { method: 'PATCH', body: JSON.stringify(body) }); await load(); }
    catch (error) { setMessage((error as Error).message); }
  };

  const testExpire = async (id: string) => {
    if (!window.confirm('Expire this TEST license immediately? This is only for staging verification.')) return;
    try { await request('/api/admin/licenses/' + id + '/test-expire', { method: 'POST' }); await load(); setMessage('TEST license expired. Verify it in the customer app.'); }
    catch (error) { setMessage((error as Error).message); }
  };

  const resetDevices = async (id: string) => {
    if (!window.confirm('Reset both registered device slots for this PIN? Existing sessions will stop working.')) return;
    try { await request('/api/admin/licenses/' + id + '/devices', { method: 'DELETE' }); await load(); }
    catch (error) { setMessage((error as Error).message); }
  };

  const logout = async () => {
    await request('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
    setAuthenticated(false); setLicenses([]); setCreated([]);
  };

  if (checking) return <div className="min-h-screen bg-[#0f0f0f] text-white flex items-center justify-center"><LoaderCircle className="animate-spin" /></div>;

  if (!authenticated) return (
    <main className="min-h-screen bg-[#0f0f0f] px-5 py-10 text-white flex items-center justify-center">
      <form onSubmit={login} className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#181818] p-6">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10"><Shield className="h-7 w-7 text-emerald-400" /></div>
        <h1 className="text-center text-2xl font-bold">License Admin</h1>
        <p className="mt-2 text-center text-sm text-white/55">Private administrator access</p>
        <label className="mt-6 block text-sm text-white/75" htmlFor="admin-password">Admin password</label>
        <input id="admin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="mt-2 w-full rounded-xl border border-white/15 bg-black/25 px-4 py-3 outline-none focus:border-emerald-400" />
        {message && <p className="mt-3 text-sm text-red-300">{message}</p>}
        <button disabled={busy || !password} className="mt-5 w-full rounded-xl bg-emerald-500 py-3 font-bold text-black disabled:opacity-50">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );

  return (
    <main className="min-h-screen bg-[#0f0f0f] px-4 py-6 text-white sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex items-center justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Studio Analytics Pro</p><h1 className="mt-1 text-2xl font-bold sm:text-3xl">License Management</h1><p className="mt-1 text-sm text-white/50">Create and control customer access PINs.</p></div>
          <button onClick={logout} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm"><LogOut className="h-4 w-4" /> Logout</button>
        </header>

        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['Total PINs', licenses.length], ['Active', licenses.filter((l) => l.status === 'active' && new Date(l.expires_at) > new Date()).length], ['Unused', licenses.filter((l) => Number(l.device_count) === 0 && l.status === 'active').length], ['Expired / Revoked', licenses.filter((l) => l.status !== 'active' || new Date(l.expires_at) <= new Date()).length]].map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-[#181818] p-4"><div className="text-2xl font-bold tabular-nums">{value}</div><div className="mt-1 text-xs text-white/50">{label}</div></div>)}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#181818] p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><KeyRound className="h-5 w-5 text-emerald-400" /> Generate PINs</h2>
          <form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-white/70">Expiry date<input type="date" min={dateInput(new Date(Date.now() + 86400000))} value={expiry} onChange={(e) => setExpiry(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-black/25 px-3 py-3 text-white" /></label>
            <label className="text-sm text-white/70">Number of PINs (1–50)<input type="number" min="1" max="50" value={count} onChange={(e) => setCount(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-black/25 px-3 py-3 text-white" /></label>
            <label className="text-sm text-white/70 sm:col-span-2">Customer note (optional)<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="Customer / order reference" className="mt-1 block w-full rounded-xl border border-white/10 bg-black/25 px-3 py-3 text-white placeholder:text-white/25" /></label>
            <button disabled={busy} className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-bold text-black disabled:opacity-50 sm:col-span-2">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Generate PIN</button>
          </form>
          {created.length > 0 && <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3"><p className="mb-2 text-sm font-semibold text-emerald-300">Copy these PINs now. Full PINs are shown only once.</p>{created.map((item) => <div key={item.id} className="flex items-center justify-between gap-2 border-t border-white/10 py-2"><code className="font-mono text-sm tracking-wider">{item.pin}</code><button onClick={() => navigator.clipboard.writeText(item.pin)} className="rounded-lg p-2 hover:bg-white/10" aria-label="Copy PIN"><Copy className="h-4 w-4" /></button></div>)}</div>}
        </section>

        {message && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{message}</p>}

        <section className="rounded-2xl border border-white/10 bg-[#181818] p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">Customer licenses</h2><button onClick={() => void load()} className="rounded-lg p-2 hover:bg-white/10" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button></div>
          {licenses.length === 0 ? <p className="py-8 text-center text-sm text-white/45">No PINs created yet.</p> : <div className="space-y-3">{licenses.map((license) => {
            const expired = new Date(license.expires_at) <= new Date();
            const active = license.status === 'active' && !expired;
            return <article key={license.id} className="rounded-xl border border-white/10 bg-black/15 p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-mono text-sm tracking-wider">••••-••••-••••-{license.pin_last4}</p><p className="mt-1 text-xs text-white/45">{license.note || 'No customer note'}</p></div><span className={active ? 'rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-300' : 'rounded-full bg-red-500/15 px-2.5 py-1 text-xs text-red-300'}>{expired ? 'Expired' : license.status}</span></div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-white/55"><span className="flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> Expires {(() => { const [year, month, day] = license.expires_at.slice(0, 10).split('-'); return `${Number(day)}/${Number(month)}/${year}`; })()}</span><span className="flex items-center gap-1"><Smartphone className="h-3.5 w-3.5" /> {license.device_count}/2 devices</span></div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => void update(license.id, { status: active ? 'revoked' : 'active' })} className="rounded-lg border border-white/10 px-3 py-2 text-xs">{active ? <><XCircle className="mr-1 inline h-3.5 w-3.5" /> Deactivate</> : <><Check className="mr-1 inline h-3.5 w-3.5" /> Reactivate</>}</button>
                <button onClick={() => void resetDevices(license.id)} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Reset devices</button>
                {testMode && license.note.toUpperCase().startsWith('TEST') && <button onClick={() => void testExpire(license.id)} className="rounded-lg border border-amber-400/30 px-3 py-2 text-xs text-amber-300">Expire now (test)</button>}
                <button onClick={() => { const value = window.prompt('Enter new expiry date (YYYY-MM-DD):', dateInput(new Date(license.expires_at))); if (value) void update(license.id, { expiresAt: value }); }} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Extend expiry</button>
              </div>
            </article>;
          })}</div>}
        </section>
        <p className="text-center text-xs text-white/35">Each PIN supports up to 2 browser profiles. Admin actions take effect on the next online license check.</p>
      </div>
    </main>
  );
}
