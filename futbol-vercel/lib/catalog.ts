/* Oyun kataloğu: takımlar, sınıflar, puan tablosu, özellikler ve pozisyonlar. */

export const TEAMS: [string, string][] = [
  ['Kırmızı Kartallar', '#c0392b'], ['Mavi Fırtına', '#2e6fd0'], ['Yeşil Vadi', '#2e9d5b'], ['Sarı Şimşek', '#e0a800'],
  ['Mor Kaplanlar', '#7a48b5'], ['Turuncu Kurtlar', '#e0701f'], ['Beyaz Atlar', '#9aa5a0'], ['Siyah Ayılar', '#2a2e2b'],
  ['Turkuaz Yelken', '#1aa6a6'], ['Bordo Aslanlar', '#7b1e3a'], ['Lacivert Şahinler', '#1f3a7a'], ['Pembe Panterler', '#d6558f'],
  ['Gri Kurtlar', '#6b7a80'], ['Altın Boğalar', '#b8962e'], ['Kahve Ayılar', '#7a5230']
];

export const CLASSES: [string, number][] = [['Amatör', 0], ['3. Lig', 20000], ['2. Lig', 40000], ['1. Lig', 70000], ['Şampiyon Lig', 130000]];

/** Atağın k. halkada durması halinde atak puanı (savunma = 100 - atak). */
export const PT: Record<number, number[]> = { 5: [0, 30, 60, 85, 90], 6: [0, 15, 45, 60, 85, 90] };

export const PENALTY = 200;
export const FLAT = 200;
export const LOWER_BONUS = 0.1;
export const PAIR_HOUR = 23;

export type Side = 'atk' | 'def';
export type FeatureKind = 'ring0' | 'ring01' | 'mid' | 'flag' | 'count';
export interface Feature {
  i: number;
  xp: number;
  name: string;
  side: Side;
  type: 'act' | 'pas';
  id: string;
  bonus: number;
  lim: { per: 'match' | 'season'; n: number } | null;
  kind?: FeatureKind;
  info?: boolean;
  desc: string;
}

type Raw = [number, string, Side, 'act' | 'pas', string | number, { per: 'match' | 'season'; n: number } | null, FeatureKind | null, string];
const M = (n: number) => ({ per: 'match' as const, n });
const S = (n: number) => ({ per: 'season' as const, n });

const RAW: Raw[] = [
  [5000, 'Hızlı kontra', 'atk', 'act', 'kontra', M(2), 'ring0', '1. halka otomatik geçilir.'],
  [10000, 'Çalım atma', 'atk', 'act', 'calim', M(1), 'mid', 'Seçilen ara halka geçilir.'],
  [15000, 'Köşe vuruşu kazanma', 'atk', 'act', 'kose', M(1), 'flag', 'Son halkada yazı-turaya 1 tura önde başlanır.'],
  [21800, 'Duvar pası', 'atk', 'act', 'duvar', M(2), 'mid', 'Seçilen ara halka geçilir.'],
  [23600, 'Taktik faul', 'def', 'act', 'faul', M(2), 'mid', 'Seçilen ara halkada atak durur; atak bir sonraki halkanın puanını alır.'],
  [25500, 'Pas antrenmanı', 'atk', 'pas', 2, null, null, 'Yazı-turada atak lehine +%2.'],
  [27300, 'Pas hatası', 'def', 'pas', 1, null, null, 'Yazı-turada savunma lehine +%1.'],
  [29100, 'Hücum analizi', 'atk', 'act', 'hanaliz', M(3), 'flag', 'Rakibin geçmiş karar yüzdelerini gösterir (alfa sürümünde etkisiz).'],
  [30900, 'Offside düşürme', 'def', 'act', 'offdus', M(1), 'mid', 'Seçilen ara halkada atak hemen durur.'],
  [32700, 'Şut antrenmanı', 'atk', 'pas', 2, null, null, 'Yazı-turada atak lehine +%2.'],
  [34500, 'Savunma antrenmanı', 'def', 'pas', 1, null, null, 'Yazı-turada savunma lehine +%1.'],
  [36400, 'Penaltı kazanma', 'atk', 'act', 'penalti', S(3), 'flag', 'Son halkada yazı-turaya 2 tura önde başlanır.'],
  [38200, 'Kaleci antrenmanı', 'def', 'pas', 1, null, null, 'Yazı-turada savunma lehine +%1.'],
  [42700, 'Kanat transferi', 'atk', 'pas', 3, null, null, 'Yazı-turada atak lehine +%3.'],
  [45500, 'Savunma analizi', 'def', 'act', 'sanaliz', M(3), 'flag', 'Rakibin geçmiş karar yüzdelerini gösterir (alfa sürümünde etkisiz).'],
  [48200, 'Offside tuzağı', 'def', 'pas', 2, null, null, 'Yazı-turada savunma lehine +%2.'],
  [50900, 'Uzatma dakikaları', 'atk', 'act', 'uzatma', M(1), 'flag', 'Atak ara halkada durdurulursa bir sonraki halkanın puanını alır.'],
  [53600, 'Yüksek pres', 'def', 'act', 'ypres', M(1), 'flag', '1. halkada atak hemen durur; savunma 100 puan alır.'],
  [56400, 'Büyük forvet transferi', 'atk', 'pas', 3, null, null, 'Yazı-turada atak lehine +%3.'],
  [59100, 'Savunmaya süper yıldız transferi', 'def', 'pas', 2, null, null, 'Yazı-turada savunma lehine +%2.'],
  [61800, 'Dönen top', 'atk', 'act', 'donen', M(2), 'count', 'Atak ara halkada durdurulursa %50 ihtimalle zincir sürer (her kullanım bir deneme).'],
  [64500, 'Kaleci çıkışı', 'def', 'act', 'kcikis', M(1), 'flag', 'Son halkada yazı-turaya 1 tura önde başlanır.'],
  [67300, 'Orta saha lideri', 'atk', 'pas', 3, null, null, 'Yazı-turada atak lehine +%3.'],
  [75500, 'Stoper transferi', 'def', 'pas', 2, null, null, 'Yazı-turada savunma lehine +%2.'],
  [80900, 'Taktik disiplini', 'atk', 'pas', 3, null, null, 'Yazı-turada atak lehine +%3.'],
  [86400, 'Penaltıyı kurtarma', 'def', 'act', 'pkurt', S(3), 'flag', 'Son halkada yazı-turaya 2 tura önde başlanır.'],
  [91800, 'Çift forvet', 'atk', 'act', 'cforvet', M(1), 'ring01', 'Zincirin ilk iki halkası otomatik geçilir.'],
  [97300, 'Orta saha presi', 'def', 'pas', 2, null, null, 'Yazı-turada savunma lehine +%2.'],
  [102700, 'Bitirici forvet', 'atk', 'pas', 4, null, null, 'Yazı-turada atak lehine +%4.'],
  [108200, 'Çift stoper', 'def', 'act', 'cstoper', M(1), 'flag', 'Atak bu zincirde (gol hariç) en fazla 60 puan alır.'],
  [113600, 'Defans lideri', 'def', 'pas', 3, null, null, 'Yazı-turada savunma lehine +%3.'],
  [119100, 'Duran top uzmanı', 'atk', 'pas', 4, null, null, 'Yazı-turada atak lehine +%4.'],
  [124500, 'Geri dönüş savunması', 'def', 'act', 'geri', M(2), 'mid', 'Seçilen ara halkayı atak geçerse %50 ihtimalle orada durdurulur.'],
  [140000, 'Süper yıldız forvet', 'atk', 'pas', 5, null, null, 'Yazı-turada atak lehine +%5.'],
  [150000, 'Dünya klasmanı kaleci', 'def', 'pas', 3, null, null, 'Yazı-turada savunma lehine +%3.'],
  [160000, 'Kaleci kurtarışı', 'def', 'act', 'kurtaris', S(2), 'flag', 'Atak yazı-turayı kazanırsa gol iptal edilir; atak son halkada durmuş sayılır (90 / 10).'],
  [170000, 'Dünya klasmanı orta saha', 'atk', 'pas', 6, null, null, 'Yazı-turada atak lehine +%6.'],
  [180000, 'Duvar gibi savunma', 'def', 'pas', 3, null, null, 'Yazı-turada savunma lehine +%3.'],
  [190000, 'Tam saha pres', 'def', 'act', 'tpres', M(1), 'flag', 'Bu zincirde her ara halkada %20 ihtimalle atak durur.'],
  [200000, 'Mucize gol', 'atk', 'act', 'mucize', S(2), 'flag', 'Zincir golle biter.']
];

export const FEATURES: Feature[] = RAW.map((r, i) => ({
  i,
  xp: r[0],
  name: r[1],
  side: r[2],
  type: r[3],
  id: r[3] === 'act' ? String(r[4]) : 'p' + i,
  bonus: r[3] === 'pas' ? Number(r[4]) : 0,
  lim: r[5],
  kind: r[6] || undefined,
  info: r[4] === 'hanaliz' || r[4] === 'sanaliz',
  desc: r[7]
}));
export const FEATURE_BY_ID: Record<string, Feature> = Object.fromEntries(FEATURES.map((f) => [f.id, f]));

export interface Position {
  n: string;
  w: number;
  /** Her seçenek: [atak kararı, bu kararı durduran savunma şıkkı] */
  p: [string, string][];
}

/** 20 pozisyon: 5 başlangıç, 8 gelişme, 7 bitiş. */
export const PH1: Position[] = [
  { n: 'Kale vuruşu', w: 40, p: [['Forvete uzun top', 'Stoper takibi'], ['Kanada çıkış', 'Bek presi'], ['Kısa pasla çıkış', 'Yüksek pres'], ['Orta sahaya havadan top', 'Orta saha çift markajı']] },
  { n: 'Taç atışı (kendi yarı saha)', w: 40, p: [['Kısa taç', 'Yakın markaj'], ['Uzun taç', 'Geri çekilme'], ['Kanat bindirmesi', 'Bek takibi'], ['Hızlı taç', 'Anında baskı']] },
  { n: 'Kontra çıkışı', w: 20, p: [['Kanat hücumu', 'Kanat kesme'], ['Merkezden dikine pas', 'Libero kapatma'], ['Uzun koşu ve vuruş', 'Taktik faul'], ['Orta saha koşusu', 'Orta saha takibi']] },
  { n: 'Santra vuruşu', w: 15, p: [['Geriye pas ve yayılma', 'Yüksek pres'], ['Dikine uzun top', 'Stoper boşluğu kapama'], ['Kanada hızlı yayılma', 'Kanat kapatma'], ['Orta sahada oyuna sokma', 'Orta saha markajı']] },
  { n: 'Savunma serbest vuruşu (kendi yarı saha)', w: 15, p: [['Hızlı kullanma', 'Anında baskı'], ['Uzun top', 'Duvarı ileri çıkarma'], ['Kısa pasla çıkış', 'Pas hattı kapatma'], ['Kanada oyun', 'Kanat kesme']] }
];
export const PH2: Position[] = [
  { n: 'Kanat ortası', w: 35, p: [['Yüksek orta', 'Hava topunu kapama'], ['Alçak orta', 'Ceza sahası içi kapanma'], ['Geri çekme pası', 'Ceza sahası önü kapama'], ['Uzak direğe orta', 'Uzak direk kapama']] },
  { n: 'Hücum yarısında taç atışı', w: 20, p: [['Kısa taç', 'Yakın pres'], ['Ceza sahasına uzun taç', 'Hava hakimiyeti'], ['Taçtan duvar pası', 'Pas arası kesme'], ['Ceza sahası önüne taç', 'Ceza sahası önü kapama']] },
  { n: 'Duvar pası', w: 30, p: [['Üçgen pas', 'Pas arası kesme'], ['Dikine koşu', 'Ofsayt hattı'], ['Çalım', 'Alan daraltma'], ['Topuk pası', 'Arkadan takip']] },
  { n: 'Kenar serbest vuruş', w: 15, p: [['Ceza sahasına ortalama', 'Hava topuna çıkış'], ['Kısa kullanma', 'Pas hattına baskı'], ['Direkt şut', 'Duvar kurma'], ['Hazırlanmış kombinasyon', 'Kombinasyon bozma']] },
  { n: 'Ara pası', w: 25, p: [['Savunma arkasına ara pas', 'Pas arası kesme'], ['Uzun diyagonal', 'Hat sıkıştırma'], ['Çift pasla geçiş', 'Çapraz kapatma'], ['Oyun değiştirme', 'Kayarak kapama']] },
  { n: 'Pivot oyunu', w: 20, p: [['Forvet arkası pas', 'Forvet arkası kapama'], ['Pivottan çevirme', 'Pivot markajı'], ['Duvar ve koşu', 'Koşu takibi'], ['Pivota uzun top', 'Hava hakimiyeti']] },
  { n: 'Kanatta bire bir', w: 25, p: [['İçe kesme', 'Dış yöne yönlendirme'], ['Çizgiye inme', 'Çizgiyi kapama'], ['Çalım ve orta', 'Alan daraltma'], ['Çifte kanat bindirmesi', 'Bek yardımı']] },
  { n: 'Ceza sahası önü serbest vuruş', w: 10, p: [['Direkt şut', 'Duvar ayarlama'], ['Pasla kullanma', 'Pas hattını kapama'], ['Perdeleme hazırlığı', 'Perde bozma'], ['Ceza sahasına ortalama', 'Hava hakimiyeti']] }
];
export const PH3: Position[] = [
  { n: 'Şut (ceza sahası içi)', w: 30, p: [['Köşeye plase', 'Kaleci köşe okuma'], ['Sert şut', 'Blok'], ['Çalımla vuruş', 'Kaleci bekleme']] },
  { n: 'Uzaktan şut', w: 20, p: [['Sert şut', 'Şut hattını kapama'], ['Falsolu şut', 'Kaleci pozisyon alma'], ['Pas arası vuruş', 'Alan daraltma']] },
  { n: 'Korner', w: 20, p: [['Yakın direk', 'Yakın direkte yığılma'], ['Uzak direk', 'Bölge savunması'], ['Kısa korner', 'Kısa köşeye baskı']] },
  { n: 'Direkt serbest vuruş', w: 12, p: [['Baraj üstü', 'Yüksek duvar'], ['Baraj yanı', 'Duvar kaydırma'], ['Alçak yer şutu', 'Kaleci kapama']] },
  { n: 'Birebir (kaleci karşısı)', w: 12, p: [['Aşırtma', 'Kaleci geri durma'], ['Kaleciyi çalımla', 'Yerde kalma'], ['Sert vuruş', 'Hızlı çıkış']] },
  { n: 'Penaltı', w: 6, p: [['Sol köşe', 'Sol köşeye atlama'], ['Sağ köşe', 'Sağ köşeye atlama'], ['Orta', 'Yerinde bekleme']] },
  { n: 'Kafa vuruşu', w: 15, p: [['Köşeye plase kafa', 'Kaleci pozisyon alma'], ['Sert kafa', 'Hava topuna çıkış'], ['Kafa pası', 'Boşluk kapama']] }
];

export const BOT_NAMES = ['Efe', 'Deniz', 'Kaan', 'Mert', 'Ece', 'Arda', 'Selin', 'Berk', 'Ada', 'Onur', 'Zeynep', 'Can', 'Burak', 'İpek', 'Emre', 'Yağız', 'Aslı', 'Tuna', 'Naz', 'Barış'];
