'use client';

import { useMemo, useState } from 'react';
import { api } from '@/lib/client';
import type { ChainView, FeatureView, Skill, StateView } from '@/lib/types';

interface Sel { on: boolean; rings: number[]; count: number }

export function PlayChain({ state, chain, onDone, onCancel }: { state: StateView; chain: ChainView; onDone: (s: StateView) => void; onCancel: () => void }) {
  const role = chain.role, len = chain.len, atk = role === 'atk';
  const avail = useMemo(() => state.features.filter((f) => f.type === 'act' && f.side === role && f.unlocked && !f.info && (f.remaining ?? 0) > 0), [state, role]);
  const [step, setStep] = useState<'skills' | 'rings'>(avail.length ? 'skills' : 'rings');
  const [sel, setSel] = useState<Record<string, Sel>>({});
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState<number[]>(() => Array(len).fill(-1));
  const [cur, setCur] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const get = (id: string): Sel => sel[id] || { on: false, rings: [], count: 0 };
  const put = (id: string, v: Partial<Sel>) => setSel((s) => ({ ...s, [id]: { ...get(id), ...v } }));

  function buildSkills(): Skill[] {
    const out: Skill[] = [];
    for (const f of avail) {
      const s = get(f.id);
      if (f.kind === 'mid') s.rings.forEach((r) => out.push({ id: f.id, ring: r }));
      else if (f.kind === 'count') for (let i = 0; i < s.count; i++) out.push({ id: f.id });
      else if (s.on) out.push({ id: f.id });
    }
    return out;
  }
  const skills = buildSkills();
  const auto = new Set<number>();
  skills.forEach((s) => {
    if (s.id === 'kontra') auto.add(0);
    else if (s.id === 'cforvet') { auto.add(0); auto.add(1); }
    else if ((s.id === 'calim' || s.id === 'duvar') && s.ring !== undefined) auto.add(s.ring);
  });
  const order = Array.from({ length: len }, (_, i) => i).filter((i) => atk ? !auto.has(i) : true);

  function startRings() {
    setErr('');
    const autoList = skills.flatMap((x) => (x.id === 'kontra' ? [0] : x.id === 'cforvet' ? [0, 1] : (x.id === 'calim' || x.id === 'duvar') && x.ring !== undefined ? [x.ring] : []));
    const clash = new Set(autoList).size !== autoList.length;
    if (clash) { setErr('Aynı halka birden fazla özellikle geçilemez.'); return; }
    if (!order.length) { setErr('Hiç karar verilecek halka kalmadı; bazı özellikleri kaldır.'); return; }
    setPicks(Array(len).fill(-1)); setIdx(0); setCur(null); setStep('rings');
  }

  async function next() {
    if (cur === null) return;
    const np = picks.slice(); np[order[idx]] = cur;
    if (idx < order.length - 1) { setPicks(np); setIdx(idx + 1); setCur(null); return; }
    setBusy(true); setErr('');
    try {
      const s = await api<StateView>('/api/chain', { picks: np, skills });
      onDone(s);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Hata');
      setBusy(false);
      if (avail.length) setStep('skills'); else { setIdx(0); setCur(null); }
    }
  }

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <span className={`rounded px-3 py-0.5 font-display font-bold tracking-widest text-white ${atk ? 'bg-atk' : 'bg-def'}`}>{atk ? 'ATAK' : 'SAVUNMA'}</span>
      <span className="label">Zincir {chain.no} · {len} halka</span>
    </div>
  );

  if (step === 'skills') {
    return (
      <section className="card">
        {header}
        <div>
          <h2 className="font-display text-3xl font-bold">Özellikler</h2>
          <p className="text-muted">Bu zincirde kullanmak istediklerini seç. Pasif özellikler otomatik uygulanır (yazı-tura: {atk ? `atak +%${state.atkPass}` : `savunma +%${state.defPass}`}).</p>
        </div>
        <div className="flex flex-col gap-3">
          {avail.map((f) => <SkillRow key={f.id} f={f} s={get(f.id)} put={(v) => put(f.id, v)} chain={chain} />)}
        </div>
        <p className="min-h-[1.25rem] font-medium text-loss" role="alert">{err}</p>
        <div className="flex flex-wrap gap-2.5">
          <button className="btn" onClick={startRings}>Kararlara geç</button>
          <button className="btn-ghost" onClick={onCancel}>Vazgeç</button>
        </div>
      </section>
    );
  }

  const ri = order[idx], ring = chain.rings[ri], last = idx === order.length - 1;
  return (
    <section className="card">
      {header}
      <div className="flex gap-1.5" aria-hidden>
        {chain.rings.map((_, i) => <i key={i} className={`h-1.5 w-7 rounded-sm ${auto.has(i) && atk ? 'bg-atk' : order.indexOf(i) < idx && order.includes(i) ? 'bg-pitch' : i === ri ? 'bg-ink' : 'bg-line'}`} />)}
      </div>
      <div>
        <div className="font-display text-3xl font-bold leading-none sm:text-4xl">{ring.n}</div>
        <p className="mt-1 text-muted">Halka {ri + 1} / {len}{ri === len - 1 ? ' · son halka' : ''}. {atk ? 'Hangi kararla devam edeceksin?' : 'Rakibin hangi kararını durduracaksın?'} Sonucu eşleşme sonrası göreceksin.</p>
        {atk && auto.size > 0 && <p className="note mt-2">Özellikle geçilecek halkalar: {Array.from(auto).sort().map((i) => i + 1).join(', ')}</p>}
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Karar seçenekleri">
        {ring.labels.map((t, i) => (
          <button key={i} aria-pressed={cur === i} onClick={() => setCur(i)}
            className={`flex min-h-16 gap-2.5 rounded-lg border-[1.5px] p-3.5 text-left font-medium hover:border-pitch ${cur === i ? 'border-pitch bg-tint' : 'border-line bg-surface'}`}>
            <span className="w-5 shrink-0 font-display font-bold text-muted">{i + 1}</span><span>{t}</span>
          </button>
        ))}
      </div>
      <p className="min-h-[1.25rem] font-medium text-loss" role="alert">{err}</p>
      <div className="flex flex-wrap items-center gap-2.5">
        <button className="btn" disabled={cur === null || busy} onClick={next}>{last ? 'Zinciri gönder' : 'Kararı kilitle'}</button>
        <button className="btn-ghost" disabled={busy} onClick={onCancel}>Vazgeç</button>
        <span className="text-sm text-muted">Vazgeçersen bu zincir baştan başlar.</span>
      </div>
    </section>
  );
}

function SkillRow({ f, s, put, chain }: { f: FeatureView; s: Sel; put: (v: Partial<Sel>) => void; chain: ChainView }) {
  const rem = f.remaining ?? 0;
  const mids = Array.from({ length: chain.len - 2 }, (_, i) => i + 1);
  return (
    <div className="rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b>{f.name}</b>
        <span className="label">{f.per === 'match' ? 'maçta' : 'sezonda'} kalan {rem}/{f.limit}</span>
      </div>
      <p className="text-sm text-muted">{f.desc}</p>
      {f.kind === 'mid' ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {mids.map((r) => {
            const on = s.rings.includes(r), full = !on && s.rings.length >= rem;
            return (
              <button key={r} type="button" disabled={full} aria-pressed={on} onClick={() => put({ rings: on ? s.rings.filter((x) => x !== r) : [...s.rings, r] })}
                className={`rounded-lg border-[1.5px] px-3 py-1.5 text-sm font-medium disabled:opacity-40 ${on ? 'border-pitch bg-tint' : 'border-line'}`}>
                Halka {r + 1}: {chain.rings[r].n}
              </button>
            );
          })}
        </div>
      ) : f.kind === 'count' ? (
        <div className="mt-2 flex items-center gap-2.5">
          <button type="button" className="btn-ghost btn-sm" disabled={s.count <= 0} onClick={() => put({ count: s.count - 1 })}>−</button>
          <b className="w-6 text-center tabular-nums">{s.count}</b>
          <button type="button" className="btn-ghost btn-sm" disabled={s.count >= rem} onClick={() => put({ count: s.count + 1 })}>+</button>
          <span className="text-sm text-muted">kullanım</span>
        </div>
      ) : (
        <label className="mt-2 flex items-center gap-2.5">
          <input type="checkbox" className="h-[18px] w-[18px] accent-[var(--pitch)]" checked={s.on} onChange={(e) => put({ on: e.target.checked })} />
          Bu zincirde kullan
        </label>
      )}
    </div>
  );
}
