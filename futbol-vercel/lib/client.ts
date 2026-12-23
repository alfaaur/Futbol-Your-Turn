export const TOKEN_KEY = 'futbol-next-token';

export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(t: string | null): void {
  try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* yoksay */ }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

export async function api<T>(path: string, body?: unknown, extraHeaders?: Record<string, string>): Promise<T> {
  const token = getToken();
  const res = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extraHeaders },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store'
  });
  let data: unknown = {};
  try { data = await res.json(); } catch { /* boş yanıt */ }
  if (!res.ok) throw new ApiError((data as { error?: string }).error || 'Beklenmeyen bir hata oluştu.', res.status);
  return data as T;
}

export const fmt = (n: number): string => Number(n).toLocaleString('tr-TR');
export const CLASS_NAMES = ['Amatör', '3. Lig', '2. Lig', '1. Lig', 'Şampiyon Lig'];
export const CLASS_XP = [0, 20000, 40000, 70000, 130000];

export const VIA_TEXT: Record<string, string> = {
  hit: 'Savunma durduran şıkkı buldu', coin: 'Yazı-tura', faul: 'Taktik faul', offdus: 'Offside düşürme', ypres: 'Yüksek pres',
  geri: 'Geri dönüş savunması', tpres: 'Tam saha pres', kurtaris: 'Kaleci kurtarışı', mucize: 'Mucize gol', brake: 'Denge freni'
};
export const RING_TEXT: Record<string, string> = {
  pass: 'Halka geçildi', auto: 'Özellikle geçildi', hit: 'Savunma atağı durdurdu', faul: 'Taktik faul: atak durdu', offdus: 'Offside düşürme: atak durdu',
  geri: 'Geri dönüş savunması: atak durdu', tpres: 'Tam saha pres: atak durdu', donen: 'Dönen top: zincir sürdü', ypres: 'Yüksek pres: atak durdu',
  brake: 'Denge freni: savunma kazandı', kurtaris: 'Kaleci kurtarışı: gol iptal edildi', coin: 'Yazı-tura'
};
