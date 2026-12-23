import { Redis } from '@upstash/redis';
import { newWorld } from './engine';
import type { World } from './types';

const KEY = 'futbol:world:v1';
const LOCK = 'futbol:lock:v1';

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

export const storageMode: 'redis' | 'memory' = redis ? 'redis' : 'memory';

const g = globalThis as unknown as { __futbolWorld?: World; __futbolChain?: Promise<unknown> };

function freshWorld(): World {
  return newWorld(Number(process.env.BOTS_PER_TEAM) || 1, Number(process.env.SEASON_LENGTH) || 14);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Dünya durumunu yükler, fn'i çalıştırır, değiştiyse geri yazar.
 * Redis varsa istekler bir kilitle sıraya girer; yoksa süreç içi bellek kullanılır (yalnızca yerel deneme için).
 */
export async function withWorld<T>(fn: (W: World) => T | Promise<T>): Promise<T> {
  if (!redis) {
    const prev = g.__futbolChain || Promise.resolve();
    const run = prev.then(async () => {
      if (!g.__futbolWorld) g.__futbolWorld = freshWorld();
      return fn(g.__futbolWorld);
    });
    g.__futbolChain = run.catch(() => undefined);
    return run;
  }
  const lockId = 'L' + Math.random().toString(36).slice(2);
  let got = false;
  for (let i = 0; i < 60 && !got; i++) {
    const r = await redis.set(LOCK, lockId, { nx: true, ex: 15 });
    if (r === 'OK') got = true; else await sleep(100);
  }
  if (!got) throw new Error('Sunucu meşgul, birkaç saniye sonra tekrar dene.');
  try {
    const stored = await redis.get<World>(KEY);
    const W = stored && typeof stored === 'object' ? stored : freshWorld();
    const before = JSON.stringify(W);
    const out = await fn(W);
    const after = JSON.stringify(W);
    if (after !== before) await redis.set(KEY, after);
    return out;
  } finally {
    const cur = await redis.get<string>(LOCK);
    if (cur === lockId) await redis.del(LOCK);
  }
}

/** Tüm veriyi sıfırlar. */
export async function wipeWorld(): Promise<void> {
  if (!redis) { g.__futbolWorld = freshWorld(); return; }
  await redis.set(KEY, JSON.stringify(freshWorld()));
}
