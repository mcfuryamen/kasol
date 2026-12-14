# Hardening AI Gateway + Auth PIN + Sesi — Ide Bisnis (2026-12-14)

Workstream B keamanan. **Tanpa OTP WA** (keputusan nobi: perbaiki selain OTP).
Dokumen ini: perubahan kode, urutan deploy, langkah dashboard Supabase yang
**belum** dikerjakan (butuh akses dashboard + keputusan nobi), patch instruction
persis untuk file milik workstream lain, dan sisa risiko.

## 1. Perubahan kode (sudah di repo lokal, belum deploy)

| File | Isi |
|---|---|
| `supabase/functions/ai-gateway/index.ts` + `logic.ts` | Sumber kanonis ai-gateway (sebelumnya hanya ada di deployment). Allowlist server `app=ide-bisnis`, `feature∈{mentor,asisten}`, mode mentor; klien LIVE lama yang mengirim `feature:"mentor"` untuk Asisten dikenali dari ketiadaan `blueprint_slug`. System prompt/skema/token/temperature dari server; field `system`/`response_schema`/`max_output_tokens`/`temperature` klien diabaikan. Entitlement Mentor server-side. Kuota atomik fail-closed. Provider `settings.ai_providers`, hanya https publik (anti-SSRF), fallback antar-provider. |
| `control/docs/ide-bisnis-ai-auth-hardening.migration.sql` | Tabel+RPC kuota AI atomik (`ai_quota_reserve/settle/status`, advisory lock per akun, pool 100/bln bersama mentor+asisten, sub-cap asisten 30, rate 6/menit, maks 2 bersamaan, reservasi basi 3 menit auto-refund) + lockout login (`auth_login_guard/record`, progresif per akun+IP). RLS default-deny, RPC hanya `service_role`. |
| `supabase/functions/account-login/index.ts` (baru) | Jalur masuk WA+PIN dengan lockout progresif sebelum password grant; pesan gagal seragam `invalid_credentials`; balasan `weak_pin:true` untuk PIN lama yang lemah. Fail-closed bila gerbang DB gagal. |
| `supabase/functions/account-register/index.ts` | Tolak PIN lemah (`weak_pin`: berulang/berurutan/umum/ekor nomor WA), konflik pendaftaran seragam `registration_conflict` 409 + jeda acak (anti-enumerasi), origin Ide Bisnis masuk baseline. |
| `idebisnis/src/supabase.ts` | Umur sesi maks 7 hari di perangkat (sebelumnya cookie cermin 30 hari tanpa batas umur sesi), cookie host-only SameSite=Lax+Secure, ekspor `clearStoredSession()`. |
| `supabase/functions/ai-gateway/logic.test.mjs` | Harness uji: `node --experimental-strip-types supabase/functions/ai-gateway/logic.test.mjs` → 109 assertion lulus (allowlist, entitlement, PIN lemah, model kuota pool/sub-cap/rate/konkurensi/refund, cek statik urutan fail-closed). |

Angka kuota (keputusan teknis workstream ini, gampang diubah di `logic.ts`):
pool **100/bulan/akun** (sama seperti kuota lama, tapi sekarang bersama),
asisten maks **30** dari pool itu, mentor token 1200 (SOP 2200), asisten 900,
temperature 0,4, prompt mentor maks 16.000 huruf, asisten 10.000.

Entitlement Mentor: bab 1–2 preview gratis untuk blueprint tampil+visible;
bab ≥3 hanya blueprint gratis katalog (harga paket Blueprint kosong/nol —
cermin gerbang klien saat ini; **catatan**: ini bertabrakan dengan aturan
"katalog ditentukan 3 status, harga kosong ≠ gratis", perlu keputusan nobi
apakah gerbang gratis Mentor mengikuti harga kosong atau penanda eksplisit)
atau pesanan `terverifikasi` milik akun untuk blueprint itu. Asisten katalog
tanpa entitlement. Katalog/pesanan gagal dibaca = 503, jalur AI tidak dibuka.

## 2. Urutan deploy (wajib berurutan, semua butuh izin nobi)

1. Jalankan `ide-bisnis-ai-auth-hardening.migration.sql` di Supabase Control
   (SQL editor / apply-migration). Idempoten.
2. Deploy Edge Function `ai-gateway` dan `account-login`, lalu
   `account-register` versi baru. Klien LIVE lama tetap kompatibel
   (kontrak status/chat sama; kode error baru jatuh ke pesan fallback klien,
   kecuali `registration_conflict`/`weak_pin` yang pesannya generik sampai
   patch §4 diterapkan).
3. Uji di beta dengan akun TES: status kuota, chat mentor bab 1, bab 3 tanpa
   pesanan (harus `not_entitled`), asisten 31× (ke-31 `feature_quota_exceeded`
   — cukup uji RPC langsung), provider dimatikan (kuota tidak terpotong),
   login salah 5× (kunci 1 menit), daftar PIN `123456` (ditolak `weak_pin`).
4. Terapkan patch klien §4, deploy beta, baru LIVE atas perintah nobi.

**Jangan** deploy ai-gateway sebelum migrasi: RPC kuota belum ada →
fail-closed 503 untuk semua chat (aman, tapi Mentor/Asisten mati).

## 3. Langkah dashboard Supabase (BELUM dikerjakan — jangan klaim tuntas)

Proyek Supabase Control (mcfury). Semua di Authentication → Settings/Providers
kecuali disebut lain. Urutan aman: kerjakan sesudah patch klien §4 siap,
karena sebagian berdampak ke semua aplikasi Akun Kasol (mitra/kaki5/rosok/
masjid), bukan cuma Ide Bisnis.

1. **Matikan signup publik**: Authentication → Providers → Email →
   matikan "Allow new users to sign up" (atau Settings → "Enable sign ups"
   off). Dampak: `supabase.auth.signUp` publik ditolak; pendaftaran resmi
   tidak terpengaruh karena `account-register` memakai Admin API
   service_role. Ini menutup pembuatan auth user liar tanpa gid Akun Kasol.
   Cek dulu tidak ada aplikasi kasol yang masih memakai `signUp` langsung.
2. **Rate limit Auth**: Authentication → Rate Limits → turunkan
   "Sign in / sign up" per IP (bawaan longgar) ke kisaran 30 per 5 menit,
   dan "Token refresh" secukupnya. Dampak: NAT bersama (kantor/warung)
   bisa kena; pantau keluhan.
3. **CAPTCHA (penutup bypass lockout)**: Authentication → Settings →
   Bot and Abuse Protection → aktifkan hCaptcha/Turnstile. **Dampak besar**:
   sesudah aktif, `signInWithPassword`/`signUp` langsung dari klien lama
   tanpa token CAPTCHA ditolak — semua klien Akun Kasol harus lebih dulu
   mengirim `captchaToken`, ATAU semua login dialihkan lewat
   `account-login` (fungsi server tidak kena CAPTCHA Auth karena password
   grant server-ke-server tetap diperiksa? — **verifikasi di staging**:
   Supabase menerapkan CAPTCHA pada endpoint Auth publik termasuk password
   grant; bila ikut tertolak, `account-login` perlu meneruskan token
   CAPTCHA dari klien). Jangan aktifkan sebelum jalur klien siap + teruji.
4. **Kebijakan password**: Authentication → Settings → Password →
   minimum length 6 (PIN), dan bila tersedia aktifkan leaked-password
   protection. Catatan: aturan PIN lemah utama tetap di
   `account-register`/`account-set-member-pin` karena password Auth = PIN.
5. **Masa sesi server**: Authentication → Sessions → Time-box user sessions
   7 hari, Inactivity timeout 7 hari (samakan dengan batas klien baru),
   dan pertimbangkan "single session per user" — **jangan** aktifkan single
   session tanpa keputusan nobi (pengguna gaptek sering ganti perangkat;
   Akun Kasol dipakai lintas aplikasi).
6. **Redirect/URL**: pastikan Site URL + Redirect URLs hanya domain resmi
   kasirsolo.com + beta yang dipakai; hapus localhost produksi bila ada.

## 4. Patch instruction persis (file workstream lain — belum diterapkan)

### 4.1 `idebisnis/src/api.ts` — login lewat account-login + lockout

Ganti isi `kasolLogin` (baris ±1110) dari `supabase.auth.signInWithPassword`
menjadi POST ke Edge Function lalu `setSession`:

```ts
const res = await supabasePost("/functions/v1/account-login", { wa, pin });
if (res.data.ok !== true) {
  const code = strField(res.data, "code");
  if (code === "locked" || code === "rate_limited") {
    const menit = Math.max(1, Math.ceil(Number(res.data.retry_after_sec || 60) / 60));
    throw new Error(`Terlalu banyak percobaan masuk. Coba lagi sekitar ${menit} menit ya.`);
  }
  if (code === "invalid_credentials") throw new Error(LOGIN_ERROR);
  throw new Error(SUPABASE_UNREACHABLE);
}
const { data, error } = await supabase.auth.setSession({
  access_token: strField(res.data, "access_token"),
  refresh_token: strField(res.data, "refresh_token"),
});
if (error || !data.session) throw new Error(SUPABASE_UNREACHABLE);
// res.data.weak_pin === true -> tampilkan ajakan ganti PIN (perlu alur
// ganti PIN sendiri; belum ada di Ide Bisnis — lihat §5).
```

`supabasePost` yang ada sudah mengirim apikey anon; pastikan ia menerima
path `/functions/v1/...` seperti pemakaian account-register yang sudah ada.

### 4.2 `idebisnis/src/api.ts` — pesan error baru

- Di `registerAccount`: tambah cabang sebelum fallback reason:
  `registration_conflict` → "Pendaftaran dengan nomor ini tidak bisa
  dilanjutkan. Kalau kamu sudah punya Akun Kasol, coba masuk ya.";
  `weak_pin` → "PIN itu terlalu mudah ditebak. Pilih 6 digit lain yang
  tidak berurutan atau berulang ya." Cabang `already_registered`/
  `auth_rejected` boleh dihapus sesudah server baru deploy.
- Di `aiGatewayErrorMessage`: tambah `not_entitled`/`blueprint_not_found`
  → pesan bab terkunci yang sama seperti gerbang klien;
  `feature_quota_exceeded` → "Jatah Asisten AI bulan ini sudah habis —
  Mentor di halaman belajar tetap bisa dipakai."; `busy` → "Asisten lagi
  menjawab pertanyaanmu yang lain, tunggu sebentar ya.";
  `app_not_allowed`/`feature_not_allowed`/`mode_not_allowed`/
  `prompt_too_long` → fallback generik (jangan tampilkan kode mentah).
- Mentor/Asisten: berhenti mengirim `system`, `response_schema`,
  `max_output_tokens`, `temperature` (server mengabaikannya; menghapus
  mengecilkan payload). Asisten kirim `feature: "asisten"` eksplisit.

### 4.3 `idebisnis/src/api.ts` — logout mencabut refresh token

`logoutAccount`: ganti `signOut({ scope: "local" })` yang ditelan
`.catch(() => null)` menjadi: coba `signOut({ scope: "local" })`, bila
error ulangi sekali, lalu **selalu** `clearStoredSession()` (impor dari
`./supabase`). Scope `local` mencabut refresh token sesi perangkat ini di
server; sesi perangkat lain tetap hidup (keputusan UX saat ini). Bila nobi
mau "keluar = semua perangkat", ganti scope ke `"global"`.

### 4.4 `idebisnis/src/App.tsx` — cookie referral host-only

Di `writeReferralAttribution` (±baris 565): hapus perhitungan `domain`
dan atribut `Domain=.kasirsolo.com`; cookie jadi host-only
`SameSite=Lax; Secure` (https). Sekali tulis juga hapus cookie lama
ber-domain agar tidak tertinggal:
`document.cookie = REFERRAL_STORAGE_KEY + "=; Max-Age=0; Path=/; Domain=.kasirsolo.com"`.
Dampak: atribusi tidak lagi terbaca subdomain lain dari cookie; kode tetap
terbawa lewat URL referral (atribusi otomatis 30 hari di server), jadi
alur resmi tidak putus. Penanda sesi `idebisnis_kasol_session` di App.tsx
sudah host-only; samakan umurnya 7 hari (`SESSION_MAX_AGE_DAYS = 7`).

### 4.5 `supabase/functions/account-set-member-pin/index.ts` — PIN lemah

Sesudah cek format PIN (±baris 250) tambah penolakan PIN lemah memakai
salinan `isWeakPin` dari `ai-gateway/logic.ts` (pola salin yang sama
seperti account-register/account-login), kode `weak_pin`. Owner yang
menetapkan PIN pegawai tidak boleh lagi memakai 123456 dsb.

### 4.6 Klien lain pembaca `already_registered`

- `kaki5/js/account.js` ±baris 278: fallback 409 ganti kode
  `registration_conflict`, reason generik yang sama seperti §4.2.
- `control/js/clients.js` ±baris 1618 ("Siapkan Login"): cabang
  `already_registered` ganti `registration_conflict` (semantik sama:
  kredensial sudah ada → sinkronkan). Catatan: ini jalur admin terautentikasi;
  enumerasi di sana risiko rendah, tapi kodenya harus ikut berubah.
- Aplikasi lain yang login langsung (mitra/kaki5/rosok/masjid): alihkan ke
  `account-login` dengan pola §4.1 sebelum CAPTCHA dashboard dinyalakan.

## 5. Sisa risiko tanpa OTP (jujur, tidak tuntas oleh batch ini)

1. **Kepemilikan nomor tidak terbukti.** Siapa pun bisa mendaftarkan nomor
   WA orang lain lebih dulu (account squatting) dan pemilik asli terkunci
   di `registration_conflict`. Tanpa OTP/verifikasi WA ini tidak bisa
   ditutup; mitigasi hanya proses manual admin.
2. **Bypass lockout lewat Auth langsung** sampai CAPTCHA + rate limit
   dashboard (§3.2–3.3) aktif dan semua klien lewat `account-login`.
   PIN 6 digit = 1 juta kombinasi; lockout progresif hanya efektif di
   jalur resmi.
3. **PIN lama yang lemah** masih berlaku; `weak_pin` hanya memberi sinyal.
   Belum ada alur ganti PIN sendiri di Ide Bisnis — perlu dibuat
   (Edge Function ganti PIN dengan PIN lama + tolak PIN lemah + cabut
   sesi lain) sebelum memaksa ganti.
4. **Enumerasi referral/akun** dari endpoint lain (validator kode referral,
   RPC profil) di luar cakupan batch ini; pesan pendaftaran dan login
   sudah diseragamkan, tapi keberadaan akun tetap bisa ditebak dari
   perilaku produk lain (mis. tautan bagikan).
5. **Sesi di localStorage** tetap bisa dicuri XSS bila ada celah XSS;
   cookie cermin bukan HttpOnly (ditulis klien). Umur 7 hari + host-only
   mengurangi paparan, bukan menghilangkan. HttpOnly sungguhan butuh
   backend sesi sendiri (di luar arsitektur sekarang).
6. **Prompt konteks Mentor** masih disusun klien (materi bab/worksheet):
   pengguna berhak atas bab itu bisa menyisipkan instruksi di konteksnya
   sendiri — dampaknya terbatas ke jawabannya sendiri dan kuotanya,
   system prompt server + penanda data-tak-tepercaya mengurangi risiko.
7. **Kuota per akun, bukan per orang**: membuat banyak akun (tanpa OTP)
   menggandakan kuota AI. Rate limit daftar per IP yang ada + CAPTCHA
   dashboard adalah penahannya.
