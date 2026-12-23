'use client';

import { useEffect, useState } from 'react';
import { TEAMS } from '@/lib/catalog';
import { api, CLASS_NAMES, fmt } from '@/lib/client';
import type { LeagueView, StateView } from '@/lib/types';
import { TeamDot } from './MatchResult';

function useLeague() {
  const [lg, setLg] = useState<LeagueView | null>(null);
  useEffect(() => { api<LeagueView>('/api/league').then(setLg).catch(() => undefined); }, []);
  return lg;
}

export function LeagueTab({ st }: { st: StateView }) {
  const lg = useLeague();
  if (!lg) return <section className="card"><p className="text-muted">Yükleniyor…</p></section>;
  const liveKeys = Object.keys(lg.live);
  return (
    <>
      <section className="card">
        <h2 className="font-display text-3xl font-bold">Takım ligi</h2>
        <p className="label">Sezon {lg.season.no}{lg.season.over ? ` · bitti, şampiyon ${lg.season.champion}` : ` · ${lg.season.daysDone}/${lg.season.length} gün`}</p>
        <p className="text-muted">Sıralama: lig puanı, gol averajı, zincir puanı toplamı (PP). Günlük sonuçlar gün bitiminde lige işlenir. Gerçek oyuncusu olan takımlar kalın yazılır.</p>
        <div className="tbl"><table>
          <thead><tr><th>#</th><th>Takım</th><th className="r">G</th><th className="r">B</th><th className="r">M</th><th className="r">Averaj</th><th className="r">PP</th><th className="r">Puan</th></tr></thead>
          <tbody>
            {lg.teams.map((t, i) => (
              <tr key={t.i} className={t.i === st.me.team ? 'me' : ''}>
                <td>{i + 1}</td><td className={t.real ? 'font-semibold' : ''}><TeamDot team={t.i} />{t.name}{t.real ? ' •' : ''}</td>
                <td className="r">{t.W}</td><td className="r">{t.D}</td><td className="r">{t.L}</td>
                <td className="r">{t.avg > 0 ? '+' : ''}{t.avg}</td><td className="r">{fmt(t.pp)}</td><td className="r"><b>{t.lp}</b></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
      <section className="card">
        <h3 className="font-display text-xl font-bold">Bugün, şu ana kadar</h3>
        <div className="tbl"><table>
          <thead><tr><th>Takım</th><th className="r">Atılan</th><th className="r">Yenilen</th><th className="r">PP</th></tr></thead>
          <tbody>
            {liveKeys.length ? liveKeys.map((k) => (
              <tr key={k}><td><TeamDot team={+k} />{TEAMS[+k][0]}</td><td className="r">{lg.live[k].gf}</td><td className="r">{lg.live[k].ga}</td><td className="r">{fmt(lg.live[k].pp)}</td></tr>
            )) : <tr><td colSpan={4} className="text-muted">Henüz eşleşme yok.</td></tr>}
          </tbody>
        </table></div>
      </section>
      {lg.seasons.length > 0 && (
        <section className="card">
          <h3 className="font-display text-xl font-bold">Geçmiş sezonlar</h3>
          <div className="tbl"><table>
            <thead><tr><th>Sezon</th><th>Şampiyon</th><th className="r">Gün</th></tr></thead>
            <tbody>{lg.seasons.slice().reverse().map((s) => <tr key={s.no}><td>{s.no}</td><td>{s.champion ?? '-'}</td><td className="r">{s.days}</td></tr>)}</tbody>
          </table></div>
        </section>
      )}
    </>
  );
}

export function PlayersTab({ st }: { st: StateView }) {
  const lg = useLeague();
  if (!lg) return <section className="card"><p className="text-muted">Yükleniyor…</p></section>;
  return (
    <section className="card">
      <h2 className="font-display text-3xl font-bold">Oyuncu sıralaması</h2>
      <p className="text-muted">Sezonluk oyuncu puanına göre. Cezalar ve rakipsiz puanlar dahildir.</p>
      <div className="tbl"><table>
        <thead><tr><th>#</th><th>Oyuncu</th><th>Sınıf</th><th className="r">Maç</th><th className="r">XP</th><th className="r">Puan</th></tr></thead>
        <tbody>
          {lg.players.map((u, i) => (
            <tr key={u.id} className={u.id === st.me.id ? 'me' : ''}>
              <td>{i + 1}</td><td><TeamDot team={u.team} />{u.name}{u.bot ? ' (bot)' : ''}</td><td>{CLASS_NAMES[u.cls]}</td>
              <td className="r">{u.matches}</td><td className="r">{fmt(u.xp)}</td><td className="r"><b>{fmt(u.pts)}</b></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </section>
  );
}
