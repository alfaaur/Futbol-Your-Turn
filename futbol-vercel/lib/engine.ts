import { randomBytes, scryptSync } from 'crypto';
import {
  BOT_NAMES, CLASSES, FEATURES, FEATURE_BY_ID, FLAT, LOWER_BONUS, PAIR_HOUR, PENALTY, PH1, PH2, PH3, PT, TEAMS,
  type Feature, type Position, type Side
} from './catalog';
import type {
  ChainEntry, ChainResult, DayState, FeatureView, LeagueView, Match, MatchChain, MatchKind, MatchSide, MatchView, PlayerDay, RingDetail,
  Skill, StateView, User, World
} from './types';

/* ===================================================================== */
/* Zaman (Türkiye saati)                                                  */
/* ===================================================================== */
export function nowMs(W: World): number { return Date.now() + W.offsetMs; }
export function trParts(ms: number): { day: string; h: number; m: number; s: number } {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const o: Record<string, string> = {};
  f.formatToParts(new Date(ms)).forEach((p) => { o[p.type] = p.value; });
  return { day: `${o.year}-${o.month}-${o.day}`, h: +o.hour, m: +o.minute, s: +o.second };
}
export const today = (W: World): string => trParts(nowMs(W)).day;
export function clockStr(W: World): string {
  const t = trParts(nowMs(W));
  return `${String(t.h).padStart(2, '0')}:${String(t.m).padStart(2, '0')}`;
}

/* ===================================================================== */
/* Yardımcılar                                                            */
/* ===================================================================== */
const rnd = (n: number) => Math.floor(Math.random() * n);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const classOf = (xp: number): number => { let c = 0; CLASSES.forEach((k, i) => { if (xp >= k[1]) c = i; }); return c; };
const unlocked = (xp: number): Feature[] => FEATURES.filter((f) => xp >= f.xp);
export const passiveBonus = (xp: number, side: Side): number => unlocked(xp).filter((f) => f.type === 'pas' && f.side === side).reduce((a, f) => a + f.bonus, 0);
const chainRole = (no: number): Side => (no % 2 === 1 ? 'atk' : 'def');
const uid = (W: World, p: string) => p + (W.seq++).toString(36) + randomBytes(3).toString('hex');

function mulberry(seed: number): () => number {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hashStr(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function weighted(rng: () => number, list: Position[], avoid?: string): Position {
  const pool = list.filter((p) => p.n !== avoid);
  let r = rng() * pool.reduce((a, p) => a + p.w, 0);
  for (const p of pool) { r -= p.w; if (r < 0) return p; }
  return pool[pool.length - 1];
}

export interface Z { len: number; rings: Position[] }
const scriptCache = new Map<string, Z[]>();
/** Bir günün 5 ortak zincir yapısı (gün anahtarından deterministik üretilir). */
export function scriptFor(day: string): Z[] {
  const hit = scriptCache.get(day);
  if (hit) return hit;
  const rng = mulberry(hashStr('futbol-' + day));
  const script: Z[] = [];
  for (let k = 0; k < 5; k++) {
    const len = rng() < 0.5 ? 5 : 6;
    const rings = [weighted(rng, PH1)];
    for (let i = 0; i < len - 2; i++) rings.push(weighted(rng, PH2, rings[rings.length - 1].n));
    rings.push(weighted(rng, PH3));
    script.push({ len, rings });
  }
  if (scriptCache.size > 40) scriptCache.clear();
  scriptCache.set(day, script);
  return script;
}
const zOf = (day: string, no: number): Z => scriptFor(day)[Math.ceil(no / 2) - 1];

/* ===================================================================== */
/* Dünya                                                                  */
/* ===================================================================== */
export function newWorld(botsPerTeam = 1, seasonLen = 14): World {
  const W: World = { v: 1, offsetMs: 0, seq: 1, users: {}, tokens: {}, days: {}, matches: {}, league: {}, season: { no: 1, startDay: '', length: seasonLen, daysDone: 0, over: false, champion: null }, seasons: [], seasonLen, botsPerTeam };
  W.season.startDay = today(W);
  return W;
}
function dayState(W: World, day: string): DayState {
  if (!W.days[day]) W.days[day] = { players: {}, paired: false, finalized: false, teamAgg: {} };
  return W.days[day];
}
function playerDay(W: World, day: string, u: User): PlayerDay {
  const d = dayState(W, day);
  if (!d.players[u.id]) d.players[u.id] = { cls: classOf(u.xp), xp: u.xp, chains: [], used: {}, matchId: null };
  return d.players[u.id];
}
const realUsers = (W: World) => Object.values(W.users).filter((u) => !u.bot);
const activeBots = (W: World) => Object.values(W.users).filter((u) => u.bot && !u.retired);
function teamAgg(W: World, day: string, team: number) {
  const a = dayState(W, day).teamAgg;
  if (!a[team]) a[team] = { gf: 0, ga: 0, pp: 0 };
  return a[team];
}

/* ===================================================================== */
/* Kimlik                                                                 */
/* ===================================================================== */
const hashPw = (pw: string, salt: string) => scryptSync(pw, salt, 32).toString('hex');
function makeUser(W: World, name: string, team: number, extra: Partial<User>): User {
  const id = uid(W, extra.bot ? 'b' : 'u');
  const u: User = { id, name, team, xp: 0, pts: 0, matches: 0, W: 0, D: 0, L: 0, gf: 0, ga: 0, bot: false, su: {}, ...extra };
  W.users[id] = u;
  return u;
}
export function userByToken(W: World, tok: string): User | null {
  const id = W.tokens[tok];
  return id && W.users[id] ? W.users[id] : null;
}
function newToken(W: World, u: User): string {
  const t = randomBytes(24).toString('hex');
  W.tokens[t] = u.id;
  const mine = Object.keys(W.tokens).filter((k) => W.tokens[k] === u.id);
  if (mine.length > 5) mine.slice(0, mine.length - 5).forEach((k) => { delete W.tokens[k]; });
  return t;
}
export function takenTeams(W: World): number[] { return realUsers(W).map((u) => u.team); }
export function register(W: World, nameIn: string, pw: string, team: number): { token: string } | { error: string } {
  const name = String(nameIn || '').trim().slice(0, 20);
  if (name.length < 2) return { error: 'Kullanıcı adı en az 2 karakter olmalı.' };
  if (String(pw || '').length < 4) return { error: 'Şifre en az 4 karakter olmalı.' };
  if (!(Number.isInteger(team) && team >= 0 && team < TEAMS.length)) return { error: 'Takım seç.' };
  if (Object.values(W.users).some((u) => u.name.toLowerCase() === name.toLowerCase())) return { error: 'Bu kullanıcı adı alınmış.' };
  if (takenTeams(W).includes(team)) return { error: 'Bu takımı başka bir oyuncu seçmiş. Başka bir takım seç.' };
  const salt = randomBytes(8).toString('hex');
  const u = makeUser(W, name, team, { salt, hash: hashPw(pw, salt) });
  ensureBots(W);
  botsPlay(W, today(W));
  return { token: newToken(W, u) };
}
export function login(W: World, nameIn: string, pw: string): { token: string } | { error: string } {
  const name = String(nameIn || '').trim().toLowerCase();
  const u = realUsers(W).find((x) => x.name.toLowerCase() === name);
  if (!u || !u.salt || u.hash !== hashPw(String(pw || ''), u.salt)) return { error: 'Kullanıcı adı veya şifre hatalı.' };
  return { token: newToken(W, u) };
}

/* ===================================================================== */
/* Botlar                                                                 */
/* ===================================================================== */
/** Gerçek oyuncusu olmayan her takıma botsPerTeam kadar bot atanır; gerçek oyuncunun takımındaki botlar çıkar. */
export function ensureBots(W: World): void {
  const real = new Set(takenTeams(W));
  for (let t = 0; t < TEAMS.length; t++) {
    const mine = activeBots(W).filter((u) => u.team === t);
    if (real.has(t)) { mine.forEach((b) => retire(W, b)); continue; }
    for (let k = mine.length; k < W.botsPerTeam; k++) makeUser(W, BOT_NAMES[rnd(BOT_NAMES.length)] + ' ' + (100 + rnd(900)), t, { bot: true });
    mine.slice(W.botsPerTeam).forEach((b) => retire(W, b));
  }
}
function retire(W: World, b: User): void {
  b.retired = true;
  const d = W.days[today(W)];
  const p = d && d.players[b.id];
  if (p && !p.matchId) delete d.players[b.id];
}
function botChain(bot: User, pd: PlayerDay, no: number, z: Z): ChainEntry {
  const role = chainRole(no), len = z.len;
  const picks = z.rings.map((r) => rnd(r.p.length));
  const c: ChainEntry = { picks, sk: [], lead: 0, dlead: 0 };
  const midRing = () => 1 + rnd(len - 2);
  for (const f of unlocked(pd.xp)) {
    if (f.type !== 'act' || f.side !== role || f.info || !f.lim) continue;
    const used = f.lim.per === 'match' ? (pd.used[f.id] || 0) : (bot.su[f.id] || 0);
    if (used >= f.lim.n || Math.random() > 0.4) continue;
    let ok = true;
    switch (f.id) {
      case 'kontra': if (picks[0] < 0) ok = false; else { picks[0] = -1; c.sk.push({ id: f.id }); } break;
      case 'calim': case 'duvar': { const r = midRing(); if (picks[r] < 0) ok = false; else { picks[r] = -1; c.sk.push({ id: f.id, ring: r }); } break; }
      case 'cforvet': if (picks[0] < 0 || picks[1] < 0) ok = false; else { picks[0] = -1; picks[1] = -1; c.sk.push({ id: f.id }); } break;
      case 'kose': c.lead = Math.max(c.lead, 1); c.sk.push({ id: f.id }); break;
      case 'penalti': c.lead = Math.max(c.lead, 2); c.sk.push({ id: f.id }); break;
      case 'kcikis': c.dlead = Math.max(c.dlead, 1); c.sk.push({ id: f.id }); break;
      case 'pkurt': c.dlead = Math.max(c.dlead, 2); c.sk.push({ id: f.id }); break;
      case 'faul': case 'offdus': case 'geri': { const r = midRing(); if (c.sk.some((s) => s.id === f.id && s.ring === r)) ok = false; else c.sk.push({ id: f.id, ring: r }); break; }
      default: c.sk.push({ id: f.id });
    }
    if (!ok) continue;
    pd.used[f.id] = (pd.used[f.id] || 0) + 1;
    bot.su[f.id] = (bot.su[f.id] || 0) + 1;
  }
  return c;
}
export function botsPlay(W: World, day: string): void {
  if (W.season.over || realUsers(W).length === 0) return;
  for (const b of activeBots(W)) {
    const pd = playerDay(W, day, b);
    if (pd.botDone || pd.chains.length) continue;
    pd.botDone = true;
    const n = [10, 10, 10, 10, 10, 9, 8, 7][rnd(8)];
    for (let no = 1; no <= n; no++) pd.chains.push(botChain(b, pd, no, zOf(day, no)));
  }
}

/* ===================================================================== */
/* Zincir çözümü                                                          */
/* ===================================================================== */
export function resolve(z: Z, A: ChainEntry, Dc: ChainEntry, ab: number, db: number, detail: boolean): ChainResult {
  const len = z.len, T = PT[len];
  const has = (c: ChainEntry, id: string) => c.sk.some((s) => s.id === id);
  const ringsOf = (c: ChainEntry, id: string) => c.sk.filter((s) => s.id === id).map((s) => s.ring as number);
  const rings: RingDetail[] = [];
  const rd = (i: number, res: string, extra?: Partial<RingDetail>) => {
    if (!detail) return;
    const pos = z.rings[i], a = A.picks[i], d = Dc.picks[i];
    rings.push({ n: pos.n, aLabel: a >= 0 ? pos.p[a][0] : null, dLabel: pos.p[d][1], stopLabel: a >= 0 ? pos.p[a][1] : null, res, ...extra });
  };
  const out = (stopAt: number | null, goal: boolean, atk: number, via: string): ChainResult => ({ stopAt, goal, atkPts: atk, defPts: 100 - atk, len, via, rings: detail ? rings : undefined });

  if (has(A, 'mucize')) return out(null, true, 100, 'mucize');
  if (has(Dc, 'ypres')) return out(1, false, 0, 'ypres');
  const faul = ringsOf(Dc, 'faul'), off = ringsOf(Dc, 'offdus'), geri = ringsOf(Dc, 'geri');
  let donen = A.sk.filter((s) => s.id === 'donen').length;
  const tp = has(Dc, 'tpres'), extend = has(A, 'uzatma');
  let stop: number | null = null, via = 'hit', goal = false, bump = false;
  for (let i = 0; i < len; i++) {
    const last = i === len - 1, mid = i > 0 && !last;
    let stopped = false, v = '';
    if (faul.includes(i)) { stopped = true; v = 'faul'; bump = true; }
    else if (off.includes(i)) { stopped = true; v = 'offdus'; }
    else {
      const a = A.picks[i], d = Dc.picks[i];
      if (a >= 0 && a === d) { stopped = true; v = 'hit'; }
      else if (mid) {
        if (geri.includes(i) && Math.random() < 0.5) { stopped = true; v = 'geri'; }
        else if (tp && Math.random() < 0.2) { stopped = true; v = 'tpres'; }
      }
    }
    if (stopped) {
      if (mid && donen > 0 && v !== 'faul') { donen--; if (Math.random() < 0.5) { rd(i, 'donen'); continue; } }
      stop = i + 1; via = v; rd(i, v); break;
    }
    if (!last) { rd(i, A.picks[i] < 0 ? 'auto' : 'pass'); continue; }
    // son halka: durduran şık bulunamadı, yazı-tura
    const p = clamp(0.5 + ab / 100 - db / 100, 0, 1), need = 9 - A.lead + Dc.dlead;
    if (p >= 0.7 && Math.random() < 0.2) { stop = len; via = 'brake'; rd(i, 'brake', { p }); break; }
    const flips: number[] = [];
    for (let k = 0; k < 17; k++) flips.push(Math.random() < p ? 1 : 0);
    const wins = flips.reduce((a, b) => a + b, 0);
    if (wins >= need) {
      if (has(Dc, 'kurtaris')) { stop = len; via = 'kurtaris'; rd(i, 'kurtaris', { p, wins, need, flips }); }
      else { goal = true; via = 'coin'; rd(i, 'coin', { p, wins, need, flips }); }
    } else { stop = len; via = 'coin'; rd(i, 'coin', { p, wins, need, flips }); }
  }
  if (goal || stop === null) return out(null, true, 100, via);
  let atk = T[stop - 1];
  if (stop < len && (bump || extend)) atk = T[stop];
  if (has(Dc, 'cstoper')) atk = Math.min(atk, 60);
  return out(stop, false, atk, via);
}

/* ===================================================================== */
/* Eşleşme                                                                */
/* ===================================================================== */
const xpGain = (pts: number, avg: number): number => Math.max(0, Math.round(avg < 0 ? (pts * 3) / 5 : pts * (avg > 0 ? avg : 1)));
const isReal = (W: World, id: string) => !W.users[id].bot;

function createMatch(W: World, day: string, aId: string, bId: string, kind: MatchKind, lowerId?: string): Match {
  const d = dayState(W, day);
  const A = W.users[aId], B = W.users[bId], pa = d.players[aId], pb = d.players[bId];
  const detail = !(A.bot && B.bot);
  const m: Match = { id: uid(W, 'm'), day, kind, a: aId, b: bId, lower: lowerId || null, res: {}, penalty: {}, chains: [] };
  const tot: Record<string, { pts: number; gf: number }> = { [aId]: { pts: 0, gf: 0 }, [bId]: { pts: 0, gf: 0 } };
  for (let k = 1; k <= 5; k++) {
    const pairs: [string, string, PlayerDay, PlayerDay][] = [[aId, bId, pa, pb], [bId, aId, pb, pa]];
    for (const [x, y, px, py] of pairs) {
      const ac = px.chains[2 * k - 2], dc = py.chains[2 * k - 1];
      if (!ac || !dc) continue;
      const r = resolve(zOf(day, 2 * k - 1), ac, dc, passiveBonus(px.xp, 'atk'), passiveBonus(py.xp, 'def'), detail);
      if (detail) m.chains.push({ k, atk: x, def: y, ...r } as MatchChain);
      tot[x].pts += r.atkPts; tot[y].pts += r.defPts;
      if (r.goal) tot[x].gf++;
    }
  }
  const ga = tot[aId].gf, gb = tot[bId].gf;
  const teamBonus: Record<string, number> = { [aId]: 0, [bId]: 0 };
  if (ga === gb && tot[aId].pts !== tot[bId].pts) teamBonus[tot[aId].pts > tot[bId].pts ? aId : bId] = 2 * Math.abs(tot[aId].pts - tot[bId].pts);
  const sides: [string, User, number, number][] = [[aId, A, ga, gb], [bId, B, gb, ga]];
  for (const [id, U, gf, gA] of sides) {
    const lb = lowerId === id ? Math.round(tot[id].pts * LOWER_BONUS) : 0;
    const pts = tot[id].pts, avg = gf - gA, gain = xpGain(pts + lb, avg);
    const result: 'W' | 'D' | 'L' = gf > gA ? 'W' : gf < gA ? 'L' : 'D';
    U.pts += pts + lb; U.xp += gain; U.matches++; U[result]++; U.gf += gf; U.ga += gA;
    const t = teamAgg(W, day, U.team); t.gf += gf; t.ga += gA; t.pp += pts + teamBonus[id];
    const side: MatchSide = { pts, bonus: lb, gf, ga: gA, avg, xp: gain, result, teamBonus: teamBonus[id], chains: d.players[id].chains.length };
    m.res[id] = side;
  }
  if (detail) { W.matches[m.id] = m; pa.matchId = m.id; pb.matchId = m.id; } else { pa.matchId = 'bb'; pb.matchId = 'bb'; }
  return m;
}
function applyPenalty(W: World, day: string, m: Match, id: string): void {
  const U = W.users[id];
  U.pts -= PENALTY; teamAgg(W, day, U.team).pp -= PENALTY; m.penalty[id] = PENALTY;
}
function createFlat(W: World, day: string, id: string): void {
  const U = W.users[id], pd = dayState(W, day).players[id];
  U.pts += FLAT;
  if (U.bot) { pd.matchId = 'bb'; return; }
  const m: Match = { id: uid(W, 'm'), day, kind: 'flat', a: id, b: null, lower: null, penalty: {}, chains: [], res: { [id]: { pts: FLAT, bonus: 0, gf: 0, ga: 0, avg: 0, xp: 0, result: '-', teamBonus: 0, chains: pd.chains.length } } };
  W.matches[m.id] = m; pd.matchId = m.id;
}
function tryInstant(W: World, day: string, id: string): void {
  const d = dayState(W, day), me = d.players[id];
  if (me.matchId || me.chains.length < 10 || W.users[id].bot) return;
  const pool = Object.keys(d.players).filter((x) => x !== id && !d.players[x].matchId && d.players[x].chains.length === 10 && d.players[x].cls === me.cls);
  if (!pool.length) return;
  const diffTeam = (x: string) => W.users[x].team !== W.users[id].team, real = (x: string) => isReal(W, x);
  const other = pool.find((x) => real(x) && diffTeam(x)) || pool.find(real) || pool.find(diffTeam) || pool[0];
  createMatch(W, day, id, other, 'instant');
}
export function pairStage(W: World, day: string): void {
  const d = dayState(W, day);
  if (d.paired) return;
  d.paired = true;
  for (let c = 0; c < CLASSES.length; c++) {
    const ids = Object.keys(d.players).filter((i) => !d.players[i].matchId && d.players[i].cls === c && d.players[i].chains.length > 0)
      .sort((x, y) => d.players[x].chains.length - d.players[y].chains.length);
    for (let i = 0; i + 1 < ids.length; i += 2) {
      const x = ids[i], y = ids[i + 1];
      const cx = d.players[x].chains.length, cy = d.players[y].chains.length;
      const m = createMatch(W, day, x, y, 'closing');
      if (Math.abs(cx - cy) >= 2) applyPenalty(W, day, m, cx < cy ? x : y);
    }
  }
}
function lowerStage(W: World, day: string): void {
  const d = dayState(W, day);
  for (let c = CLASSES.length - 1; c >= 1; c--) {
    const seekers = Object.keys(d.players).filter((i) => !d.players[i].matchId && d.players[i].cls === c && d.players[i].chains.length > 0)
      .sort((x, y) => W.users[y].xp - W.users[x].xp);
    for (const s of seekers) {
      if (d.players[s].matchId) continue;
      const cands = Object.keys(d.players).filter((i) => !d.players[i].matchId && d.players[i].cls === c - 1 && d.players[i].chains.length > 0)
        .sort((x, y) => W.users[y].xp - W.users[x].xp);
      if (cands.length) createMatch(W, day, s, cands[0], 'lower', cands[0]);
    }
  }
  Object.keys(d.players).forEach((i) => { if (!d.players[i].matchId && d.players[i].chains.length > 0) createFlat(W, day, i); });
}

/* ===================================================================== */
/* Lig, gün ve sezon                                                      */
/* ===================================================================== */
export function leagueRows(W: World) {
  const real = new Set(takenTeams(W));
  return TEAMS.map((t, i) => {
    const L = W.league[i] || { lp: 0, gf: 0, ga: 0, pp: 0, W: 0, D: 0, L: 0 };
    return { i, name: t[0], ...L, avg: L.gf - L.ga, real: real.has(i) };
  }).sort((a, b) => b.lp - a.lp || b.avg - a.avg || b.pp - a.pp || b.gf - a.gf);
}
export function finalizeDay(W: World, day: string): void {
  const d = dayState(W, day);
  if (d.finalized) return;
  pairStage(W, day); lowerStage(W, day);
  Object.keys(d.teamAgg).forEach((ti) => {
    const a = d.teamAgg[ti];
    const L = W.league[ti] || (W.league[ti] = { lp: 0, gf: 0, ga: 0, pp: 0, W: 0, D: 0, L: 0 });
    const res = a.gf > a.ga ? 'W' : a.gf < a.ga ? 'L' : 'D';
    L.lp += res === 'W' ? 3 : res === 'D' ? 1 : 0; L[res]++; L.gf += a.gf; L.ga += a.ga; L.pp += a.pp;
    a.res = res;
  });
  d.finalized = true;
  const S = W.season;
  if (!S.over && day >= S.startDay) {
    S.daysDone++;
    if (S.daysDone >= S.length) { S.over = true; S.champion = leagueRows(W)[0].name; }
  }
}
export function tick(W: World): void {
  const t = trParts(nowMs(W)), day = t.day;
  Object.keys(W.days).filter((k) => k < day && !W.days[k].finalized).sort().forEach((k) => finalizeDay(W, k));
  dayState(W, day);
  botsPlay(W, day);
  if (t.h >= PAIR_HOUR) pairStage(W, day);
  prune(W, day);
}
function prune(W: World, day: string): void {
  const keys = Object.keys(W.days).sort();
  keys.filter((k) => k < day && W.days[k].finalized).slice(0, -2).forEach((k) => { delete W.days[k]; });
  const keep = new Set(Object.keys(W.days));
  const days = Array.from(new Set(Object.values(W.matches).map((m) => m.day))).sort().reverse().slice(0, 14);
  Object.keys(W.matches).forEach((id) => { if (!days.includes(W.matches[id].day) && !keep.has(W.matches[id].day)) delete W.matches[id]; });
}
function allRealMatched(W: World, day: string): boolean {
  const d = dayState(W, day), reals = realUsers(W);
  return reals.length > 0 && reals.every((x) => d.players[x.id] && d.players[x.id].matchId);
}
export function endDay(W: World): void {
  const day = today(W);
  finalizeDay(W, day);
  const t = trParts(nowMs(W));
  W.offsetMs += ((23 - t.h) * 3600 + (59 - t.m) * 60 + (60 - t.s)) * 1000 + 2000;
  tick(W);
}
export function fastSeason(W: World): void {
  let guard = 0;
  while (!W.season.over && guard++ < 400) endDay(W);
}
export function newSeason(W: World, len?: number): void {
  const day = today(W);
  if (len && len >= 1) W.seasonLen = clamp(Math.floor(len), 1, 120);
  Object.keys(W.days).filter((k) => k < day && !W.days[k].finalized).sort().forEach((k) => finalizeDay(W, k));
  const old = W.season;
  W.seasons.push({ no: old.no, days: old.daysDone, over: old.over, champion: old.champion, table: leagueRows(W).map((r) => ({ name: r.name, lp: r.lp, gf: r.gf, ga: r.ga, pp: r.pp })) });
  W.seasons = W.seasons.slice(-30);
  W.league = {};
  Object.values(W.users).forEach((u) => { u.pts = 0; u.matches = 0; u.W = 0; u.D = 0; u.L = 0; u.gf = 0; u.ga = 0; u.su = {}; });
  W.season = { no: old.no + 1, startDay: day, length: W.seasonLen, daysDone: 0, over: false, champion: null };
  const d = W.days[day];
  if (d) d.teamAgg = {};
  tick(W);
}
export function setBotsPerTeam(W: World, n: number): void {
  W.botsPerTeam = clamp(Math.floor(n), 0, 10);
  ensureBots(W);
  botsPlay(W, today(W));
}

/* ===================================================================== */
/* Zincir gönderme (gerçek oyuncu)                                        */
/* ===================================================================== */
export interface ChainBody { picks?: unknown; skills?: unknown }

export function submitChain(W: World, u: User, body: ChainBody): string | null {
  if (W.season.over) return 'Sezon bitti. Yeni sezon başlatılınca oynayabilirsin.';
  const day = today(W), pd = playerDay(W, day, u);
  if (pd.matchId) return 'Bugünkü maçın tamamlandı, yeni zincir oynayamazsın.';
  if (pd.chains.length >= 10) return 'Bugün 10 zinciri de tamamladın.';
  const no = pd.chains.length + 1, role = chainRole(no), z = zOf(day, no), len = z.len;
  if (!Array.isArray(body.picks) || body.picks.length !== len) return 'Eksik karar.';
  const picks = (body.picks as unknown[]).map((x) => Math.trunc(Number(x)));
  const rawSk = Array.isArray(body.skills) ? (body.skills as unknown[]) : [];
  if (rawSk.length > 12) return 'Geçersiz özellik listesi.';
  const sk: Skill[] = [], auto = new Set<number>(), counts: Record<string, number> = {}, seen = new Set<string>();
  let lead = 0, dlead = 0;
  for (const raw of rawSk) {
    const s = raw as { id?: unknown; ring?: unknown };
    const f: Feature | undefined = typeof s.id === 'string' ? FEATURE_BY_ID[s.id] : undefined;
    if (!f || f.type !== 'act' || f.side !== role || f.info) return 'Bu zincirde kullanılamayan bir özellik seçildi.';
    if (f.xp > pd.xp) return `${f.name} henüz açılmadı.`;
    counts[f.id] = (counts[f.id] || 0) + 1;
    const entry: Skill = { id: f.id };
    if (f.kind === 'ring0') { if (auto.has(0)) return 'İlk halka birden fazla özellikle geçilemez.'; auto.add(0); }
    else if (f.kind === 'ring01') { if (auto.has(0) || auto.has(1)) return 'İlk iki halka başka bir özellikle çakışıyor.'; auto.add(0); auto.add(1); }
    else if (f.kind === 'mid') {
      const r = Math.trunc(Number(s.ring));
      if (!(r >= 1 && r <= len - 2)) return `${f.name} için ara halka seç.`;
      if (seen.has(f.id + ':' + r)) return `${f.name} aynı halkada iki kez kullanılamaz.`;
      seen.add(f.id + ':' + r);
      if (f.id === 'calim' || f.id === 'duvar') { if (auto.has(r)) return 'Bir halka iki özellikle geçilemez.'; auto.add(r); }
      entry.ring = r;
    }
    if (f.id === 'kose') lead = Math.max(lead, 1);
    if (f.id === 'penalti') lead = Math.max(lead, 2);
    if (f.id === 'kcikis') dlead = Math.max(dlead, 1);
    if (f.id === 'pkurt') dlead = Math.max(dlead, 2);
    sk.push(entry);
  }
  for (const id of Object.keys(counts)) {
    const f = FEATURE_BY_ID[id], lim = f.lim as { per: 'match' | 'season'; n: number };
    const used = lim.per === 'match' ? (pd.used[id] || 0) : (u.su[id] || 0);
    if (used + counts[id] > lim.n) return `${f.name} için kullanım hakkın yetersiz.`;
    if ((f.kind === 'flag' || f.kind === 'ring0' || f.kind === 'ring01') && counts[id] > 1) return `${f.name} bir zincirde yalnızca bir kez kullanılabilir.`;
  }
  for (let i = 0; i < len; i++) {
    if (auto.has(i)) { picks[i] = -1; continue; }
    if (!(picks[i] >= 0 && picks[i] < z.rings[i].p.length)) return 'Geçersiz karar.';
  }
  for (const id of Object.keys(counts)) {
    const f = FEATURE_BY_ID[id], lim = f.lim as { per: 'match' | 'season'; n: number };
    if (lim.per === 'match') pd.used[id] = (pd.used[id] || 0) + counts[id]; else u.su[id] = (u.su[id] || 0) + counts[id];
    if (lim.per === 'match') u.su[id] = u.su[id] || 0;
  }
  pd.chains.push({ picks, sk, lead, dlead });
  if (pd.chains.length === 10) tryInstant(W, day, u.id);
  if (pd.matchId && allRealMatched(W, day)) endDay(W);
  return null;
}

/* ===================================================================== */
/* Görünümler                                                             */
/* ===================================================================== */
function matchView(W: World, m: Match, me: string, brief = false): MatchView {
  const opp = m.a === me ? m.b : m.a, O = opp ? W.users[opp] : null;
  const v: MatchView = {
    id: m.id, day: m.day, kind: m.kind, mine: m.res[me], opp: O ? { name: O.name, team: O.team, cls: classOf(O.xp), bot: O.bot } : null,
    oppRes: opp ? m.res[opp] : null, penalty: m.penalty[me] || 0, oppPenalty: opp ? m.penalty[opp] || 0 : 0, lowerMe: m.lower === me
  };
  if (!brief) v.chains = m.chains.map((c) => ({ k: c.k, mineAtk: c.atk === me, stopAt: c.stopAt, goal: c.goal, atkPts: c.atkPts, defPts: c.defPts, len: c.len, via: c.via, rings: c.rings }));
  return v;
}
export function stateFor(W: World, u: User): StateView {
  const day = today(W), pd = playerDay(W, day, u), d = dayState(W, day);
  const script = scriptFor(day);
  const chains = script.flatMap((z, k) => [1, 2].map((o) => {
    const no = 2 * k + o, role = chainRole(no);
    return { no, role, len: z.len, done: no <= pd.chains.length, rings: z.rings.map((r) => ({ n: r.n, labels: r.p.map((x) => (role === 'atk' ? x[0] : x[1])) })) };
  }));
  const mine = (m: Match) => m.a === u.id || m.b === u.id;
  const prev = Object.values(W.matches).filter((m) => mine(m) && m.day < day).sort((x, y) => (x.day < y.day ? 1 : -1));
  const features: FeatureView[] = FEATURES.map((f) => {
    const used = f.lim ? (f.lim.per === 'match' ? pd.used[f.id] || 0 : u.su[f.id] || 0) : 0;
    return { id: f.id, name: f.name, side: f.side, type: f.type, xp: f.xp, bonus: f.bonus, desc: f.desc, unlocked: pd.xp >= f.xp, info: !!f.info, kind: f.kind, per: f.lim?.per, limit: f.lim?.n, remaining: f.lim ? Math.max(0, f.lim.n - used) : undefined };
  });
  const real = realUsers(W).length;
  return {
    me: { id: u.id, name: u.name, team: u.team, xp: u.xp, cls: classOf(u.xp), pts: u.pts, matches: u.matches, W: u.W, D: u.D, L: u.L, gf: u.gf, ga: u.ga },
    day, clock: clockStr(W), pairHour: PAIR_HOUR, paired: d.paired, chains, done: pd.chains.length, locked: !!pd.matchId,
    match: pd.matchId && W.matches[pd.matchId] ? matchView(W, W.matches[pd.matchId], u.id) : null,
    lastMatch: prev[0] ? matchView(W, prev[0], u.id) : null,
    history: prev.slice(0, 7).map((m) => matchView(W, m, u.id, true)),
    season: W.season, features, atkPass: passiveBonus(pd.xp, 'atk'), defPass: passiveBonus(pd.xp, 'def'),
    realPlayers: real, botTeams: TEAMS.length - new Set(takenTeams(W)).size
  };
}
export function leagueView(W: World): LeagueView {
  const day = today(W);
  return {
    teams: leagueRows(W), live: dayState(W, day).teamAgg,
    players: Object.values(W.users).filter((u) => !u.retired).sort((a, b) => b.pts - a.pts).slice(0, 50)
      .map((u) => ({ id: u.id, name: u.name, team: u.team, cls: classOf(u.xp), xp: u.xp, pts: u.pts, matches: u.matches, bot: u.bot })),
    season: W.season, seasons: W.seasons
  };
}
export function adminState(W: World) {
  const day = today(W), d = dayState(W, day);
  return {
    day, clock: clockStr(W), offsetMin: Math.round(W.offsetMs / 60000), paired: d.paired,
    real: realUsers(W).length, bots: activeBots(W).length, playersToday: Object.keys(d.players).length,
    season: W.season, seasonLen: W.seasonLen, botsPerTeam: W.botsPerTeam, champion: leagueRows(W)[0].name,
    teamsTaken: takenTeams(W), users: realUsers(W).map((u) => ({ name: u.name, team: u.team, xp: u.xp })),
    days: Object.keys(W.days).sort().map((k) => ({ day: k, finalized: W.days[k].finalized, paired: W.days[k].paired }))
  };
}
export function adminClock(W: World, action: 'advance' | 'gotime' | 'resetclock', a: { minutes?: number; h?: number; m?: number }): void {
  if (action === 'advance') W.offsetMs += (Number(a.minutes) || 0) * 60000;
  else if (action === 'resetclock') W.offsetMs = 0;
  else {
    const t = trParts(nowMs(W)), target = (Number(a.h) || 0) * 60 + (Number(a.m) || 0), cur = t.h * 60 + t.m;
    let delta = target - cur; if (delta < 0) delta += 1440;
    W.offsetMs += delta * 60000;
  }
  tick(W);
}
