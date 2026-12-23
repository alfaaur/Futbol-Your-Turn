'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { TEAMS } from '@/lib/catalog';
import { api, setToken } from '@/lib/client';

export function Auth({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [pw, setPw] = useState('');
  const [team, setTeam] = useState<number | null>(null);
  const [taken, setTaken] = useState<number[]>([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ taken: number[] }>('/api/teams').then((r) => setTaken(r.taken)).catch(() => undefined);
  }, [mode]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    if (mode === 'register' && team === null) { setErr('Bir takım seç.'); return; }
    setBusy(true);
    try {
      const r = await api<{ token: string }>(mode === 'register' ? '/api/register' : '/api/login', mode === 'register' ? { name, pw, team } : { name, pw });
      setToken(r.token);
      onDone();
    } catch (er) {
      setErr(er instanceof Error ? er.message : 'Hata');
    } finally { setBusy(false); }
  }

  const reg = mode === 'register';
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3.5">
      <header className="card">
        <span className="label">Alfa sürümü</span>
        <h1 className="font-display text-5xl font-bold leading-none">Futbol karar oyunu</h1>
        <p>Günde 10 atak zinciri: 5&apos;inde atak, 5&apos;inde savunma. Her halkada gizlice bir karar verirsin; rakibinle eşleşince kararlar karşılaştırılıp puanlanır. Seçmediğin 14&apos;e kadar takımı botlar oynar.</p>
      </header>
      <form className="card" onSubmit={submit}>
        <h2 className="font-display text-3xl font-bold">{reg ? 'Kayıt ol' : 'Giriş yap'}</h2>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="nm">Kullanıcı adı</label>
          <input id="nm" className="field" value={name} maxLength={20} autoComplete="username" onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pw">Şifre</label>
          <input id="pw" type="password" className="field" value={pw} autoComplete={reg ? 'new-password' : 'current-password'} onChange={(e) => setPw(e.target.value)} required />
        </div>
        {reg && (
          <div>
            <div className="label mb-1.5">Takımın</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {TEAMS.map((t, i) => {
                const isTaken = taken.includes(i);
                return (
                  <button key={i} type="button" disabled={isTaken} aria-pressed={team === i} onClick={() => setTeam(i)}
                    className={`flex items-center gap-2.5 rounded-lg border-[1.5px] px-3 py-2.5 text-left font-medium disabled:opacity-40 ${team === i ? 'border-pitch bg-tint' : 'border-line bg-surface'}`}>
                    <span className="h-3 w-3 shrink-0 rounded-full border-2 border-ink" style={{ background: t[1] }} />
                    <span>{t[0]}{isTaken ? ' (dolu)' : ''}</span>
                  </button>
                );
              })}
            </div>
            <p className="note mt-2">Her takımı yalnızca bir gerçek oyuncu seçebilir. Seçilmeyen takımları botlar oynar.</p>
          </div>
        )}
        <p className="min-h-[1.25rem] font-medium text-loss" role="alert">{err}</p>
        <div className="flex flex-wrap gap-2.5">
          <button className="btn" type="submit" disabled={busy}>{reg ? 'Kayıt ol' : 'Giriş yap'}</button>
          <button className="btn-ghost" type="button" onClick={() => { setMode(reg ? 'login' : 'register'); setErr(''); }}>{reg ? 'Hesabım var' : 'Yeni hesap oluştur'}</button>
        </div>
      </form>
    </div>
  );
}
