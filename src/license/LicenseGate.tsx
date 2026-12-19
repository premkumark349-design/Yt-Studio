import React, { useEffect, useState } from 'react';
import { AppWindow, KeyRound, LoaderCircle, ShieldCheck, WifiOff } from 'lucide-react';
import App from '../App';

const SESSION_KEY = 'studio_license_session_v1';
const DEVICE_KEY = 'studio_license_device_v1';
const VERIFIED_KEY = 'studio_license_verified_v1';
const GRACE_MS = 72 * 60 * 60 * 1000;

function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID() + crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) => v.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

async function api<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed.') as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  return data as T;
}

export default function LicenseGate() {
  const [status, setStatus] = useState<'checking' | 'locked' | 'active'>('checking');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      const token = localStorage.getItem(SESSION_KEY);
      if (!token) {
        try {
          const healthRes = await fetch('/api/license/health', { credentials: 'same-origin' });
          const health = await healthRes.json().catch(() => ({}));
          if (!cancelled && healthRes.ok && health.previewMode === true) {
            setStatus('active');
            return;
          }
        } catch {
          // fall through to locked screen
        }
        if (!cancelled) setStatus('locked');
        return;
      }
      try {
        const result = await api<{ active: boolean; verifiedAt: string; previewMode?: boolean }>('/api/license/verify', { sessionToken: token });
        if (cancelled) return;
        if (result.previewMode) {
          setStatus('active');
          return;
        }
        localStorage.setItem(VERIFIED_KEY, String(Date.now()));
        setStatus(result.active ? 'active' : 'locked');
      } catch (error) {
        if (cancelled) return;
        const statusCode = (error as Error & { status?: number }).status;
        if (statusCode !== undefined && statusCode < 500) {
          localStorage.removeItem(SESSION_KEY);
          localStorage.removeItem(VERIFIED_KEY);
          setMessage((error as Error).message);
          setStatus('locked');
          return;
        }
        const lastVerified = Number(localStorage.getItem(VERIFIED_KEY) || 0);
        if (lastVerified > 0 && Date.now() - lastVerified <= GRACE_MS) {
          setOffline(true);
          setStatus('active');
        } else {
          setMessage('Internet connection required to verify your license. Your 72-hour offline allowance has ended or has not started yet.');
          setStatus('locked');
        }
      }
    };
    void check();
    return () => { cancelled = true; };
  }, []);

  const activate = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const result = await api<{ sessionToken: string; verifiedAt: string }>('/api/license/activate', {
        pin,
        deviceId: getDeviceId(),
      });
      localStorage.setItem(SESSION_KEY, result.sessionToken);
      localStorage.setItem(VERIFIED_KEY, String(Date.now()));
      setOffline(false);
      setStatus('active');
    } catch (error) {
      setMessage((error as Error).message || 'Activation failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (status === 'checking') {
    return <div className="min-h-screen bg-[#0f0f0f] text-white flex items-center justify-center gap-3"><LoaderCircle className="animate-spin" /> Checking your license…</div>;
  }
  if (status === 'active') {
    return <><App />{offline && <div role="status" className="fixed bottom-[calc(72px+env(safe-area-inset-bottom))] left-3 right-3 z-[40] mx-auto max-w-md rounded-xl bg-amber-500/95 px-3 py-2 text-center text-[11px] font-semibold leading-snug text-black shadow-lg backdrop-blur-sm lg:bottom-4">Offline access · reconnect within 72 hours to keep your license verified.</div>}</>;
  }

  return (
    <main className="min-h-screen bg-[#0f0f0f] px-5 py-10 text-white flex items-center justify-center">
      <section className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#181818] p-6 shadow-2xl">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10"><ShieldCheck className="h-7 w-7 text-emerald-400" /></div>
        <h1 className="text-center text-2xl font-bold">Activate your app</h1>
        <p className="mt-2 text-center text-sm text-white/60">Enter the unique license PIN provided by your app seller.</p>
        <form onSubmit={activate} className="mt-7 space-y-4">
          <label htmlFor="license-pin" className="block text-sm font-medium text-white/80">Activation PIN</label>
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/20 px-3 focus-within:border-emerald-400">
            <KeyRound className="h-5 w-5 shrink-0 text-white/45" />
            <input id="license-pin" value={pin} onChange={(e) => setPin(e.target.value.toUpperCase())} placeholder="XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" maxLength={14} className="w-full bg-transparent py-4 text-center font-mono text-lg tracking-widest outline-none placeholder:text-white/25" />
          </div>
          {message && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{message}</p>}
          <button disabled={busy || pin.replace(/[^a-z0-9]/gi, '').length !== 12} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-4 font-bold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <AppWindow className="h-5 w-5" />}
            {busy ? 'Activating…' : 'Activate now'}
          </button>
        </form>
        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-white/40"><WifiOff className="h-4 w-4" /> Secure online license verification</div>
      </section>
    </main>
  );
}
