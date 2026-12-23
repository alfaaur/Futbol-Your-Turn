'use client';

import { useState } from 'react';
import { TEAMS } from '@/lib/catalog';
import { api, fmt } from '@/lib/client';
import type { StateView } from '@/lib/types';
import { ChainDetails, MatchSummary, TeamDot } from './MatchResult';
import { PlayChain } from './PlayChain';

export function MatchTab({ st, setSt }: { st: StateView; setSt: (s: StateView) => void }) {
  const [playing, setPlaying] = useState(false);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const n = st.done, next = st.chains[n], over = st.season.over;

  if (playing && next) return <PlayChain state={st} chain={next} onDone={(s) => { setSt(s); setPlaying(false); }} onCancel={() => setPlaying(false)} />;

  async function endDay() {
    setBusy(true);
    try { setSt(await api<StateView>('/api/endday', {})); } catch { /* yoksay */ }
    setBusy(false); setAsk(false);
  }

  return (
    <>
      {over ? (
        <section className="card">
          <span className="label">Sezon {st.season.no} bitti</span>
          <h2 className="font-display text-3xl font-bold">Şampiyon: {st.season.champion ?? '-'}</h2>
          <p className="text-muted">Oyun, yeni sezon başlatılana kadar kapalı. Yeni sezonu yönetim sayfasından (/admin) başlatabilirsin.</p>
        </section>
      ) : (
        <p className="label">Sezon {st.season.no} · {st.season.daysDone}/{st.season.length} gün tamamlandı</p>
      )}

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-3xl font-bold">Bugünün maçı</h2>
          <span className="label">{st.day} · {n}/10 zincir</span>
        </div>
        <div className="grid grid-cols-10 gap-1.5">
          {st.chains.map((c) => (
            <div key={c.no} role="img" aria-label={`Zincir ${c.no}, ${c.role === 'atk' ? 'atak' : 'savunma'}${c.done ? ', tamamlandı' : ''}`}
              className={`grid h-9 place-items-center rounded-md border-[1.5px] font-display font-bold ${c.done ? 'border-pitch bg-pitch text-onpitch' : c.role === 'atk' ? 'border-atk text-muted' : 'border-def text-muted'} ${c.no === n + 1 && !st.locked ? 'outline outline-[3px] outline-offset-1 outline-pitch' : ''}`}>
              {c.role === 'atk' ? 'A' : 'S'}
            </div>
          ))}
        </div>
        {!st.locked && !over && n < 10 && next && (
          <div><button className="btn" onClick={() => setPlaying(true)}>Zincir {next.no}&apos;i oyna ({next.role === 'atk' ? 'atak' : 'savunma'}, {next.len} halka)</button></div>
        )}
        {st.match ? <MatchSummary m={st.match} /> : n >= 10 ? (
          <p><b>10 zinciri tamamladın.</b> Aynı sınıftan bir rakip bulunduğunda anında eşleşirsin; bulunmazsa saat {st.pairHour}:00&apos;te eşleştirme yapılır.</p>
        ) : (
          <p className="text-muted">Eşleşme için en iyisi 10 zinciri tamamlamak. Zincir sayın rakibinle 2 veya daha fazla farklıysa az oynayan taraf 200 puan ceza alır. {st.paired ? 'Saat 23:00 eşleştirmesi yapıldı; eşleşmediysen gün sonunda alt sınıftan biriyle eşleştirilirsin.' : `Saat ${st.pairHour}:00'te kalan oyuncular zincir sayısına göre eşleştirilir.`}</p>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          {!over && (ask ? (
            <>
              <button className="btn" disabled={busy} onClick={endDay}>Evet, günü bitir</button>
              <button className="btn-ghost" onClick={() => setAsk(false)}>Vazgeç</button>
            </>
          ) : <button className="btn-ghost" onClick={() => setAsk(true)}>Günü bitir</button>)}
          <span className="text-sm text-muted">{ask ? 'Kalan botlar maçlarını yapar, gün lige işlenir ve yeni gün başlar.' : 'Tüm gerçek oyuncular eşleşince gün kendiliğinden biter.'}</span>
        </div>
        <p className="note">{st.realPlayers} gerçek oyuncu, {st.botTeams} takımı bot oynuyor.</p>
      </section>

      {st.match ? <ChainDetails m={st.match} /> : n === 0 && st.lastMatch && (
        <>
          <section className="card">
            <span className="label">Gün tamamlandı · {st.lastMatch.day}</span>
            <h2 className="font-display text-3xl font-bold">Son maçın</h2>
            <MatchSummary m={st.lastMatch} />
          </section>
          <ChainDetails m={st.lastMatch} />
        </>
      )}

      {st.history.length > 0 && (
        <section className="card">
          <h3 className="font-display text-xl font-bold">Önceki maçlar</h3>
          <div className="tbl"><table>
            <thead><tr><th>Gün</th><th>Rakip</th><th>Skor</th><th className="r">Puan</th><th className="r">XP</th></tr></thead>
            <tbody>
              {st.history.map((h) => (
                <tr key={h.id}>
                  <td>{h.day}</td>
                  <td>{h.opp ? <><TeamDot team={h.opp.team} />{h.opp.name}</> : 'Rakipsiz'}</td>
                  <td>{h.kind === 'flat' ? '-' : `${h.mine.gf} – ${h.mine.ga}`}</td>
                  <td className="r">{fmt(h.mine.pts + h.mine.bonus - h.penalty)}</td>
                  <td className="r">+{fmt(h.mine.xp)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>
      )}
      <span className="hidden">{TEAMS.length}</span>
    </>
  );
}
