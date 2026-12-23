import { NextResponse, type NextRequest } from 'next/server';
import {
  adminClock, adminState, endDay, ensureBots, fastSeason, leagueView, login, newSeason, pairStage, register, setBotsPerTeam, stateFor,
  submitChain, takenTeams, tick, today, userByToken
} from './engine';
import { storageMode, withWorld, wipeWorld } from './store';
import { TEAMS } from './catalog';


const err = (error: string, status = 400) => NextResponse.json({ error }, { status });

function adminOk(req: NextRequest): boolean {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return true;
  return req.headers.get('x-admin-key') === pw;
}

/** Tüm API uçlarının ortak işleyicisi. `name` uç adıdır (state, chain, admin, ...). */
export async function handler(req: NextRequest, name: string) {
  const method = req.method;
  let body: Record<string, any> = {};
  if (method === 'POST') { try { body = await req.json(); } catch { body = {}; } }
  const path = name === 'admin' ? 'admin/' + String(body.action || 'state') : name;
  const bearer = (req.headers.get('authorization') || '').replace('Bearer ', '');

  try {
    // ---- genel ----
    if (path === 'tick') {
      const cron = process.env.CRON_SECRET;
      if (cron && req.headers.get('authorization') !== `Bearer ${cron}`) return err('Yetkisiz', 401);
      await withWorld((W) => { tick(W); });
      return NextResponse.json({ ok: true });
    }
    if (path === 'teams' && method === 'GET') {
      const taken = await withWorld((W) => { tick(W); return takenTeams(W); });
      return NextResponse.json({ teams: TEAMS, taken });
    }
    if (path === 'register' && method === 'POST') {
      const r = await withWorld((W) => { tick(W); return register(W, String(body.name ?? ''), String(body.pw ?? ''), Number(body.team)); });
      return 'error' in r ? err(r.error) : NextResponse.json(r);
    }
    if (path === 'login' && method === 'POST') {
      const r = await withWorld((W) => login(W, String(body.name ?? ''), String(body.pw ?? '')));
      return 'error' in r ? err(r.error) : NextResponse.json(r);
    }

    // ---- yönetim ----
    if (path.startsWith('admin/')) {
      if (!adminOk(req)) return err('Yönetim şifresi hatalı.', 401);
      const action = path.slice(6);
      if (action === 'check') return NextResponse.json({ ok: true, storage: storageMode, passwordSet: !!process.env.ADMIN_PASSWORD });
      if (action === 'wipe' && method === 'POST') { await wipeWorld(); }
      const out = await withWorld((W) => {
        tick(W);
        switch (action) {
          case 'state': break;
          case 'advance': case 'gotime': case 'resetclock': adminClock(W, action, body); break;
          case 'endday': endDay(W); break;
          case 'fastseason': fastSeason(W); break;
          case 'newseason': newSeason(W, Number(body.len)); break;
          case 'botsperteam': setBotsPerTeam(W, Number(body.n)); break;
          case 'pair': pairStage(W, today(W)); break;
          case 'wipe': ensureBots(W); break;
          default: return null;
        }
        return adminState(W);
      });
      if (!out) return err('Bilinmeyen işlem', 404);
      return NextResponse.json({ ...out, storage: storageMode });
    }

    // ---- oyuncu ----
    const r = await withWorld((W) => {
      tick(W);
      const u = userByToken(W, bearer);
      if (!u) return { status: 401, error: 'Giriş gerekli.' } as const;
      if (path === 'state' && method === 'GET') return { status: 200, data: stateFor(W, u) } as const;
      if (path === 'league' && method === 'GET') return { status: 200, data: leagueView(W) } as const;
      if (path === 'chain' && method === 'POST') {
        const e = submitChain(W, u, body);
        return e ? ({ status: 400, error: e } as const) : ({ status: 200, data: stateFor(W, u) } as const);
      }
      if (path === 'endday' && method === 'POST') { endDay(W); return { status: 200, data: stateFor(W, u) } as const; }
      return { status: 404, error: 'Bulunamadı' } as const;
    });
    if ('error' in r) return err(r.error as string, r.status);
    return NextResponse.json(r.data);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Sunucu hatası';
    return err(msg, 500);
  }
}

