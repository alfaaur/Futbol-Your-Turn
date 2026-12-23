# Futbol karar oyunu: Alfa (Next.js + TypeScript + Tailwind)

Tek kod tabanı: oyun arayüzü, API ve oyun motoru. Vercel'de çalışacak şekilde hazırlandı.

## Oyun kuralları (özet)
- Gün Türkiye saatiyle 00:00–23:59. Her gün 5 ortak zincir yapısı üretilir; zincir 2k−1 atak, 2k savunma.
- Her takımı yalnızca **bir gerçek oyuncu** seçebilir. Seçilmeyen takımları botlar oynar
  (1 gerçek oyuncu → 14 takım bot, 2 gerçek oyuncu → 13 takım bot, …). Takım başına bot sayısı `BOTS_PER_TEAM` (varsayılan 1).
- 10 zinciri bitiren, aynı sınıftan bekleyen biriyle (öncelik gerçek oyuncu, yoksa bot) anında eşleşir.
  23:00'te kalanlar zincir sayısına göre eşleşir (fark ≥ 2 ise az oynayana 200 puan ceza).
  Gün sonunda eşleşmeyen, bir alt sınıftaki en yüksek XP'li ile eşleşir (ceza yok, alt sınıfa %10 bonus yalnız oyuncu puanına).
  Hâlâ eşleşmeyen sabit 200 puan alır (yalnız bireysel).
- Tüm gerçek oyuncular eşleşince gün **otomatik** biter: botlar maçlarını yapar, lig ve oyuncu sıralaması güncellenir, yeni gün başlar.
  "Maç" sekmesindeki **Günü bitir** düğmesi de aynısını elle yapar.
- 20 pozisyon (5 başlangıç, 8 gelişme, 7 bitiş), 40 özellik (tasarım dokümanındaki sıra ve XP eşikleri).
  Pasifler yazı-tura olasılığına eklenir, aktifler zincir başına seçilir. Hücum/savunma analizi bilgi özellikleri olduğu için etkisizdir.
- Maç XP'si = o maçın oyuncu puanı × o maçın averajı (0 → 1, negatif → puanın 3/5'i). XP düşmez.
- Son halkada yazı-tura: atak en az 9/17. Olasılık ≥ %70 ise her 5 kararın 1'ini savunma otomatik kazanır.
- Sezon varsayılan 14 gün (`SEASON_LENGTH`). Sezon bitince oyun kapanır; yönetim sayfasından yeni sezon başlatılır.

## GitHub'a yüklenecek dosyalar
Zip'i açınca çıkan **`futbol-next` klasörünün içindekilerin tamamını** deponun köküne yükle (klasörün kendisini değil, içindekileri;
`package.json` depoda en üstte görünmeli). Aşağıdaki 38 dosyanın hepsi gerekir:

```
package.json            package-lock.json       tsconfig.json         next-env.d.ts
next.config.mjs         postcss.config.js       tailwind.config.ts    vercel.json
README.md               .gitignore              .env.example
public/robots.txt
app/globals.css         app/layout.tsx          app/page.tsx          app/icon.svg
app/admin/page.tsx
app/api/admin/route.ts  app/api/chain/route.ts  app/api/endday/route.ts  app/api/league/route.ts
app/api/login/route.ts  app/api/register/route.ts  app/api/state/route.ts  app/api/teams/route.ts  app/api/tick/route.ts
components/Auth.tsx     components/LeagueTab.tsx  components/MatchResult.tsx  components/MatchTab.tsx
components/PlayChain.tsx  components/ProfileTab.tsx
lib/api.ts  lib/catalog.ts  lib/client.ts  lib/engine.ts  lib/store.ts  lib/types.ts
```
Dikkat:
- `.gitignore` ve `.env.example` gizli dosyadır (adı nokta ile başlar). Windows Gezgini'nde "Gizli öğeler"i aç, yoksa yüklemeye dahil olmaz.
- GitHub'ın web arayüzünde klasörleri sürükle-bırak yapabilirsin. Dosya sayısı 38; yükledikten sonra depoda `app`, `components`, `lib`, `public` klasörlerinin ve her birinin içindeki dosyaların göründüğünü kontrol et.
- Daha güvenlisi GitHub Desktop veya `git` ile yüklemektir: klasörü depo olarak ekle, commit et, push et.
- `node_modules` ve `.next` klasörlerini yükleme (zaten pakette yok).

## Vercel'e yükleme
1. Klasörü bir GitHub deposuna yükle (veya klasörde `npx vercel` çalıştır).
2. Vercel'de **Add New → Project** ile depoyu içe aktar. Framework otomatik "Next.js" seçilir; ayar gerekmez.
3. **Kalıcı depolama (zorunlu):** Projede **Storage → Create / Connect → Upstash Redis** (Marketplace, ücretsiz plan yeterli) seç ve projeye bağla.
   `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN` ortam değişkenleri otomatik eklenir (eski "KV" değişken adları da desteklenir).
   Redis bağlanmazsa veriler bellekte tutulur ve Vercel'de sık sık sıfırlanır; yönetim sayfası bunu uyarı olarak gösterir.
4. **Settings → Environment Variables:** `ADMIN_PASSWORD` ekle (yönetim sayfasını korur). İstersen `BOTS_PER_TEAM`, `SEASON_LENGTH` da ekle.
5. Redis'i ve değişkenleri ekledikten sonra **Redeploy** et.
6. Siteyi aç, kayıt ol, `/admin` sayfasından saati/günü/sezonu yönet.

Günün otomatik kapanması için `vercel.json` iki günlük cron tanımlar (23:00 ve 00:05, Türkiye saati). Cron çalışmasa da her istek gün geçişini ve eşleştirmeyi kendisi tetikler.

## Yerelde çalıştırma
```
npm install
npm run dev
```
Redis değişkenleri yoksa veriler bellekte tutulur (yalnızca yerel deneme için uygundur).

## Notlar
- Alfa sürümü: aynı anda birkaç test oyuncusu için tasarlandı. Dünya durumu tek bir Redis anahtarında tutulur ve her istek bir kilitle sıralanır.
- `next.config.mjs` içinde tip ve lint hataları dağıtımı engellemeyecek şekilde kapatıldı; `npm run typecheck` ile kontrol edebilirsin.
- Yönetim sayfasında "Tüm verileri sil" her şeyi (kullanıcılar dahil) sıfırlar.
