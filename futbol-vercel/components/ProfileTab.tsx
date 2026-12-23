'use client';

import { CLASS_NAMES, CLASS_XP, fmt } from '@/lib/client';
import type { StateView } from '@/lib/types';

export function ProfileTab({ st }: { st: StateView }) {
  const m = st.me, c = m.cls, next = CLASS_XP[c + 1];
  const pct = next ? Math.min(100, Math.round(((m.xp - CLASS_XP[c]) / (next - CLASS_XP[c])) * 100)) : 100;
  return (
    <>
      <section className="card">
        <h2 className="font-display text-3xl font-bold">{m.name}</h2>
        <div className="flex flex-wrap justify-between gap-2"><strong>{CLASS_NAMES[c]}</strong><span className="tabular-nums text-muted">{fmt(m.xp)} XP{next ? ` · sonraki sınıf ${fmt(next)}` : ''}</span></div>
        <div className="h-2.5 overflow-hidden rounded-md bg-line"><i className="block h-full bg-pitch" style={{ width: `${pct}%` }} /></div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="stat"><span className="label">Oyuncu puanı</span><b>{fmt(m.pts)}</b></div>
          <div className="stat"><span className="label">Maç</span><b>{m.matches}</b></div>
          <div className="stat"><span className="label">G / B / M</span><b>{m.W}/{m.D}/{m.L}</b></div>
          <div className="stat"><span className="label">Atılan / yenilen</span><b>{m.gf}/{m.ga}</b></div>
        </div>
        <p className="note">Her maçın XP&apos;si = o maçta aldığın oyuncu puanı × o maçın gol averajı (attığın − yediğin). Averaj 0 ise çarpan 1, negatifse puanın 3/5&apos;i alınır. XP düşmez.</p>
      </section>
      <section className="card">
        <h3 className="font-display text-xl font-bold">Özellikler</h3>
        <p className="text-muted">Bugünkü yazı-tura bonusun: atakta +%{st.atkPass}, savunmada +%{st.defPass}. Özellikler XP eşiklerine göre açılır; bugün açılanlar bir sonraki gün başlangıcında güncellenir.</p>
        <div className="tbl"><table>
          <thead><tr><th>XP</th><th>Özellik</th><th>Taraf</th><th>Etki</th><th>Durum</th></tr></thead>
          <tbody>
            {st.features.map((f) => (
              <tr key={f.id} className={f.unlocked ? '' : 'opacity-50'}>
                <td className="tabular-nums">{fmt(f.xp)}</td>
                <td>{f.name}</td>
                <td className={f.side === 'atk' ? 'text-atk' : 'text-def'}>{f.side === 'atk' ? 'Atak' : 'Savunma'}{f.type === 'pas' ? ' · pasif' : ' · aktif'}</td>
                <td className="whitespace-normal">{f.desc}</td>
                <td>{!f.unlocked ? 'kilitli' : f.type === 'pas' ? 'açık' : f.info ? 'bilgi (etkisiz)' : `kalan ${f.remaining}/${f.limit} (${f.per === 'match' ? 'maç' : 'sezon'})`}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
    </>
  );
}
