'use client';

import { useCallback, useEffect, useState } from 'react';
import { TEAMS } from '@/lib/catalog';
import { api } from '@/lib/client';

interface Admin {
  day: string; clock: string; offsetMin: number; paired: boolean; real: number; bots: number; playersToday: number;
  season: { no: number; daysDone: number; length: number; over: boolean; champion: string | null };
  seasonLen: number; botsPerTeam: number; champion: string; storage: 'redis' | 'memory';
  users: { name: string; team: number; xp: number }[];
  days: { day: string; finalized: boolean; paired: boolean }[];
}

export default function AdminPage() {
  const [key, setKey] = useState('');
  const [s, setS] = useState<Admin | null>(null);
  const [msg, setMsg] = useState('');
  const [len, setLen] = useState(14);
  const [bpt, setBpt] = useState(1);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);

  const call = useCallback(async (action: string, body: Record<string, unknown> = {}, k = key) => {
    setBusy(true);
    try {
      const r = await api<Admin>('/api/admin', { action, ...body }, { 'x-admin-key': k });
      setS(r); setLen(r.seasonLen); setBpt(r.botsPerTeam); setMsg('');
      try { sessionStorage.setItem('futbol-admin-key', k); } catch { /* yoksay */ }
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Hata'); setS(null); }
    setBusy(false);
  }, [key]);

  useEffect(() => {
    let k = '';
    try { k = sessionStorage.getItem('futbol-admin-key') || ''; } catch { /* yoksay */ }
    setKey(k); call('state', {}, k);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const Btn = ({ a, body, children, ghost }: { a: string; body?: Record<string, unknown>; children: React.ReactNode; ghost?: boolean }) => (
    <button className={`${ghost ? 'btn-ghost' : 'btn'} btn-sm`} disabled={busy} onClick={() => call(a, body)}>{children}</button>
  );

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3.5">
      <header className="card">
        <h1 className="font-display text-4xl font-bold">Alfa yönetim paneli</h1>
        <p className="text-muted">Test içindir. Oyun: <a className="font-semibold text-pitch underline" href="/">ana sayfa</a></p>
        {!s && (
          <form className="flex flex-wrap items-center gap-2.5" onSubmit={(e) => { e.preventDefault(); call('state'); }}>
            <label htmlFor="ak">Yönetim şifresi</label>
            <input id="ak" type="password" className="field max-w-xs" value={key} onChange={(e) => setKey(e.target.value)} />
            <button className="btn btn-sm" type="submit">Giriş</button>
          </form>
        )}
        {msg && <p className="font-medium text-loss" role="alert">{msg}</p>}
      </header>

      {s && (
        <>
          {s.storage === 'memory' && (
            <p className="rounded-lg border border-loss p-3 text-sm text-loss">Kalıcı depolama bağlı değil (Upstash Redis). Veriler yalnızca bellekte tutuluyor ve Vercel&apos;de sık sık sıfırlanır. README&apos;deki adımla Redis bağla.</p>
          )}
          <section className="card">
            <h2 className="font-display text-2xl font-bold">Durum</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="stat"><span className="label">Sunucu saati</span><b className="!text-2xl">{s.day} {s.clock}</b></div>
              <div className="stat"><span className="label">Gerçek / bot</span><b>{s.real} / {s.bots}</b></div>
              <div className="stat"><span className="label">Bugün oynayan</span><b>{s.playersToday}</b></div>
              <div className="stat"><span className="label">Sezon {s.season.no}</span><b>{s.season.daysDone}/{s.season.length}</b></div>
              <div className="stat"><span className="label">23:00 eşleştirmesi</span><b className="!text-2xl">{s.paired ? 'yapıldı' : 'bekliyor'}</b></div>
              <div className="stat"><span className="label">{s.season.over ? 'Şampiyon' : 'Lider'}</span><b className="!text-xl">{s.season.over ? s.season.champion : s.champion}</b></div>
            </div>
            {s.users.length > 0 && <p className="text-sm text-muted">Gerçek oyuncular: {s.users.map((u) => `${u.name} (${TEAMS[u.team][0]}, ${u.xp} XP)`).join(' · ')}</p>}
          </section>

          <section className="card">
            <h2 className="font-display text-2xl font-bold">Gün ve sezon</h2>
            <div className="flex flex-wrap gap-2"><Btn a="endday">Günü bitir, yeni güne geç</Btn><Btn a="fastseason">Sezonu hızlı bitir</Btn></div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="len" className="text-sm text-muted">Yeni sezon süresi (gün)</label>
              <input id="len" type="number" min={1} max={120} className="field !w-20" value={len} onChange={(e) => setLen(+e.target.value)} />
              <Btn a="newseason" body={{ len }} ghost>Yeni sezon başlat</Btn>
            </div>
            <p className="note">&quot;Günü bitir&quot; eşleştirmeleri yapar, sonuçları lige işler ve saati sonraki günün başına alır. Sezon bitince şampiyon belirlenir; &quot;Yeni sezon başlat&quot; ligi ve sezonluk puanları sıfırlar (XP ve sınıflar korunur).</p>
          </section>

          <section className="card">
            <h2 className="font-display text-2xl font-bold">Botlar</h2>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="bpt" className="text-sm text-muted">Gerçek oyuncusu olmayan takım başına bot</label>
              <input id="bpt" type="number" min={0} max={10} className="field !w-20" value={bpt} onChange={(e) => setBpt(+e.target.value)} />
              <Btn a="botsperteam" body={{ n: bpt }} ghost>Uygula</Btn>
            </div>
            <p className="note">Bir takımı seçen gerçek oyuncu geldiğinde o takımın botları çıkar. Botlar her gün zincirlerini kendileri oynar ve XP kazandıkça özellikleri açar.</p>
          </section>

          <section className="card">
            <h2 className="font-display text-2xl font-bold">Saat</h2>
            <div className="flex flex-wrap gap-2">
              <Btn a="advance" body={{ minutes: 30 }} ghost>+30 dk</Btn>
              <Btn a="advance" body={{ minutes: 120 }} ghost>+2 saat</Btn>
              <Btn a="gotime" body={{ h: 22, m: 55 }} ghost>22:55&apos;e git</Btn>
              <Btn a="gotime" body={{ h: 23, m: 0 }} ghost>23:00&apos;a git</Btn>
              <Btn a="gotime" body={{ h: 23, m: 59 }} ghost>23:59&apos;a git</Btn>
              <Btn a="resetclock" ghost>Gerçek saate dön</Btn>
            </div>
          </section>

          <section className="card">
            <h2 className="font-display text-2xl font-bold">Elle tetikle</h2>
            <div className="flex flex-wrap gap-2">
              <Btn a="pair" ghost>23:00 eşleştirmesini şimdi yap</Btn>
              {sure
                ? <button className="btn btn-sm !bg-loss" disabled={busy} onClick={() => { setSure(false); call('wipe'); }}>Emin misin? Tekrar tıkla</button>
                : <button className="btn btn-sm !bg-loss" onClick={() => setSure(true)}>Tüm verileri sil</button>}
            </div>
          </section>

          <section className="card">
            <h2 className="font-display text-2xl font-bold">Günler</h2>
            <div className="tbl"><table>
              <thead><tr><th>Gün</th><th>Eşleştirme</th><th>Lige işlendi</th></tr></thead>
              <tbody>{s.days.map((d) => <tr key={d.day}><td>{d.day}</td><td>{d.paired ? 'evet' : 'hayır'}</td><td>{d.finalized ? 'evet' : 'hayır'}</td></tr>)}</tbody>
            </table></div>
          </section>
        </>
      )}
    </div>
  );
}
