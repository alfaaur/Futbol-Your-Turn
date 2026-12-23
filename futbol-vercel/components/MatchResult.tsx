'use client';

import { useState } from 'react';
import { TEAMS } from '@/lib/catalog';
import { CLASS_NAMES, RING_TEXT, VIA_TEXT, fmt } from '@/lib/client';
import type { MatchView } from '@/lib/types';

export function TeamDot({ team }: { team: number }) {
  return <span className="mr-1.5 inline-block h-3 w-3 rounded-full border-2 border-muted align-[-1px]" style={{ background: TEAMS[team]?.[1] ?? '#999' }} />;
}

const KIND_TEXT: Record<string, string> = { instant: 'Anında eşleşme', closing: 'Gün içi eşleştirme', lower: 'Alt/üst sınıf eşleşmesi', flat: 'Rakipsiz' };

export function MatchSummary({ m }: { m: MatchView }) {
  const r = m.mine, o = m.oppRes;
  if (m.kind === 'flat' || !o || !m.opp) {
    return (
      <div className="flex flex-col gap-1.5">
        <div className="font-display text-4xl font-bold leading-none">Rakip bulunamadı</div>
        <p className="text-muted">Eşleşecek oyuncu çıkmadı. Sabit {r.pts} puan bireysel sıralamana eklendi.</p>
      </div>
    );
  }
  const title = r.result === 'W' ? 'Kazandın' : r.result === 'L' ? 'Kaybettin' : 'Berabere';
  const color = r.result === 'W' ? 'text-pitch' : r.result === 'L' ? 'text-loss' : '';
  const kind = m.kind === 'lower' ? (m.lowerMe ? 'Üst sınıftan rakiple eşleştin (%10 puan bonusu)' : 'Alt sınıftan bir rakiple eşleştin') : KIND_TEXT[m.kind];
  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <span className="label"><TeamDot team={m.opp.team} />{kind} · {m.opp.name}{m.opp.bot ? ' (bot)' : ''} · {CLASS_NAMES[m.opp.cls]}</span>
        <div className={`mt-1.5 font-display text-4xl font-bold leading-none sm:text-5xl ${color}`}>{title} · {r.gf} – {r.ga}</div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="stat"><span className="label">Oyuncu puanın</span><b>{fmt(r.pts + r.bonus)}</b></div>
        <div className="stat"><span className="label">Rakip puanı</span><b>{fmt(o.pts + o.bonus)}</b></div>
        <div className="stat"><span className="label">Averaj</span><b>{r.avg > 0 ? '+' : ''}{r.avg}</b></div>
        <div className="stat"><span className="label">Kazanılan XP</span><b>+{fmt(r.xp)}</b></div>
      </div>
      {r.bonus > 0 && <p className="note">Alt sınıf bonusu: +{r.bonus} puan oyuncu puanına eklendi.</p>}
      {r.teamBonus > 0 && <p className="note">Beraberlikte zincir puanı üstünlüğün nedeniyle takımına +{fmt(r.teamBonus)} puan eklendi.</p>}
      {m.penalty > 0 && <p className="note text-loss">Zincir sayısı farkı nedeniyle {m.penalty} puan ceza aldın (oyuncu sıralaman ve günlük takım puanın).</p>}
      {m.oppPenalty > 0 && <p className="note">Rakibin az zincir oynadığı için {m.oppPenalty} puan ceza aldı.</p>}
      <p className="note">Takımının lig puanı gün sonunda, o gün takımının tüm eşleşmelerinin toplamına göre hesaplanır.</p>
    </div>
  );
}

export function ChainDetails({ m }: { m: MatchView }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!m.chains || !m.chains.length) return null;
  return (
    <section className="card">
      <h3 className="font-display text-xl font-bold">Zincirlerin</h3>
      {m.chains.map((c) => {
        const key = `${c.k}${c.mineAtk ? 'a' : 'd'}`, isOpen = open === key;
        const res = c.goal ? (c.mineAtk ? 'GOL attın' : 'Gol yedin') : c.via === 'ypres' ? 'Yüksek pres: atak hemen durdu' : `${c.stopAt}. halkada durdu`;
        const pts = c.mineAtk ? c.atkPts : c.defPts;
        return (
          <div key={key} className="border-t border-line pt-3 first:border-t-0 first:pt-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-2.5 py-0.5 font-display text-sm font-bold tracking-wider text-white ${c.mineAtk ? 'bg-atk' : 'bg-def'}`}>{c.mineAtk ? 'ATAK' : 'SAVUNMA'}</span>
                <b>{res}</b>
                <span className="text-muted">· {pts} puan{VIA_TEXT[c.via] && c.via !== 'hit' && c.via !== 'coin' ? ` · ${VIA_TEXT[c.via]}` : ''}</span>
              </span>
              <button className="btn-ghost btn-sm" onClick={() => setOpen(isOpen ? null : key)}>{isOpen ? 'Gizle' : 'Halkalar'}</button>
            </div>
            {isOpen && (
              <div className="mt-2 flex flex-col">
                {(c.rings || []).length === 0 && <p className="note">Bu zincir bir özellik nedeniyle halka halka oynanmadan sonuçlandı ({VIA_TEXT[c.via] || c.via}).</p>}
                {(c.rings || []).map((r, i) => (
                  <div key={i} className="grid grid-cols-[auto_1fr] gap-x-3 border-b border-line py-2 text-sm">
                    <b>{i + 1}</b>
                    <div>
                      <b>{r.n}</b><br />
                      Atak: {r.aLabel ? r.aLabel : <i>özellikle geçildi</i>} · Savunma: {r.dLabel}<br />
                      <span className="text-muted">
                        {r.res === 'coin' ? `Yazı-tura ${r.wins}/17 (gereken ${r.need}), olasılık %${Math.round((r.p ?? 0) * 100)}` : r.res === 'brake' ? `Denge freni: savunma kazandı (olasılık %${Math.round((r.p ?? 0) * 100)})` : RING_TEXT[r.res] || r.res}
                        {r.res === 'kurtaris' ? ` (yazı-tura ${r.wins}/17)` : ''}
                      </span>
                      {r.flips && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {r.flips.map((f, j) => <span key={j} className={`grid h-5 w-5 place-items-center rounded-full text-[0.65rem] font-bold text-white ${f ? 'bg-atk' : 'bg-def'}`}>{f ? 'A' : 'S'}</span>)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
