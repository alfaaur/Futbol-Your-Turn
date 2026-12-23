'use client';

import { useCallback, useEffect, useState } from 'react';
import { Auth } from '@/components/Auth';
import { LeagueTab, PlayersTab } from '@/components/LeagueTab';
import { TeamDot } from '@/components/MatchResult';
import { MatchTab } from '@/components/MatchTab';
import { ProfileTab } from '@/components/ProfileTab';
import { ApiError, CLASS_NAMES, api, fmt, getToken, setToken } from '@/lib/client';
import type { StateView } from '@/lib/types';

type Tab = 'mac' | 'lig' | 'oyuncu' | 'profil';
const TABS: [Tab, string][] = [['mac', 'Maç'], ['lig', 'Lig'], ['oyuncu', 'Oyuncular'], ['profil', 'Profil']];

export default function Page() {
  const [st, setSt] = useState<StateView | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('mac');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!getToken()) { setSt(null); setReady(true); return; }
    try { setSt(await api<StateView>('/api/state')); setError(''); }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) { setToken(null); setSt(null); }
      else setError(e instanceof Error ? e.message : 'Hata');
    }
    setReady(true);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 30000);
    return () => clearInterval(t);
  }, [refresh]);

  if (!ready) return <p className="mx-auto max-w-3xl text-muted">Yükleniyor…</p>;
  if (!st) return <Auth onDone={refresh} />;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-ink px-4 py-3 text-bg">
        <b className="font-display text-xl tracking-wide"><TeamDot team={st.me.team} />{st.me.name}</b>
        <div className="flex flex-wrap items-center gap-3.5 text-sm opacity-90">
          <span>{CLASS_NAMES[st.me.cls]} · <span className="tabular-nums">{fmt(st.me.xp)} XP</span></span>
          <span className="tabular-nums">{st.day} · {st.clock}</span>
          <button className="rounded-lg border border-bg px-3 py-1.5 text-sm font-semibold" onClick={() => { setToken(null); setSt(null); }}>Çıkış</button>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {TABS.map(([k, t]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`rounded-lg border-[1.5px] px-3.5 py-2 font-semibold ${tab === k ? 'border-pitch bg-pitch text-onpitch' : 'border-line'}`}>{t}</button>
        ))}
      </div>
      {error && <p className="font-medium text-loss" role="alert">{error}</p>}
      {tab === 'mac' && <MatchTab st={st} setSt={setSt} />}
      {tab === 'lig' && <LeagueTab st={st} />}
      {tab === 'oyuncu' && <PlayersTab st={st} />}
      {tab === 'profil' && <ProfileTab st={st} />}
    </div>
  );
}
