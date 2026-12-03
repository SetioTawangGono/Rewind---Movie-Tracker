# Rewind Implementation Plan

Dec 3, 2026 · @Theizsst

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun Rewind, web pelacak film dan series pribadi dengan Supabase dan frontend HTML, CSS, JavaScript biasa.

**Architecture:** Situs statis multi-halaman; tiap halaman mengimpor ES modules dari `js/`. Logika murni (filter, statistik, progres, pemetaan respons API) dipisah ke modul yang diuji dengan `node --test`. Data dan login lewat Supabase (Auth, Postgres dengan RLS); dua Edge Function menyembunyikan key TMDB dan Movie of the Night.

**Tech Stack:** HTML, CSS, JavaScript (ES modules); `@supabase/supabase-js` 2.x dari CDN (versi dipin); Supabase Edge Functions; TMDB API v3; Streaming Availability API (Movie of the Night, lewat RapidAPI); Node 20+ (`node:test`); Supabase CLI dan Docker untuk tes database lokal.

**Spec:** Dokumen “Rewind — Desain Proyek” (https://claude.ai/artifact/2P1Pbtv8g2dNvDPjzQqdvo). Ekspor ke `docs/superpowers/specs/2026-12-03-rewind-design.md` supaya ikut ke repo.

## Global Constraints

- Hanya film dan series (tipe `film` dan `series`); tanpa novel dan manhwa.
- Frontend: HTML, CSS, dan JavaScript biasa tanpa framework; satu file HTML per halaman; logika dibagi ke ES modules; pustaka Supabase dari CDN.
- RLS aktif di semua tabel; setiap baris hanya bisa dibaca dan diubah pemiliknya.
- Key TMDB dan Movie of the Night hanya ada sebagai secret Supabase di Edge Function, tidak pernah di kode browser.
- Status: `mau_ditonton`, `sedang_ditonton`, `selesai`, `dihentikan`. Rating: bilangan bulat 1 sampai 10, boleh kosong.
- Palet: `#0F2A1D`, `#375534`, `#6B9071`, `#AEC3B0`, `#E3EED4`; mode gelap sebagai bawaan.
- Metadata disimpan di database saat judul ditambahkan; ketersediaan platform di-cache dan diperbarui paling sering sekali sehari per judul.
- Form manual selalu tersedia, apa pun hasil pencarian.
- Negara badge platform bawaan `ID`.
- Atribusi TMDB wajib tampil; proyek non-komersial.
- Bahasa antarmuka: Indonesia. Semua teks dari pengguna dirender lewat `escapeHtml`.

## Review Focus

1. Judul yang sama (`tmdb_id` sama) ditambahkan dua kali oleh satu pengguna: ditolak dengan pesan “Sudah ada di koleksimu”. (Tugas 1 dan 8)
2. Sesi habis saat halaman terbuka: panggilan data gagal 401 dan pengguna dialihkan ke login, bukan layar kosong. (Tugas 6)
3. Kuota API habis (429): halaman Tambah tetap bisa dipakai lewat form manual, dengan pesan yang jelas. (Tugas 3 dan 8)
4. Pengguna mengganti negara: cache ketersediaan negara lama tidak ditampilkan. (Tugas 2 dan 9)
5. Judul manual berisi HTML, misalnya `<script>`: tampil sebagai teks, tidak dieksekusi. (Tugas 2 dan 7)

---

### Task 1: Skema database dan RLS

**Files:**

- Create: `supabase/migrations/0001_init.sql`
- Test: `supabase/tests/rls.test.sql`

**Interfaces:**

- Consumes: tidak ada.
- Produces: tabel `profiles(id uuid pk -> auth.users, display_name text, country text default 'ID')`, barisnya dibuat otomatis oleh trigger saat pengguna mendaftar. Tabel `titles(id, user_id default auth.uid(), type, title, year, poster_url, overview, genres text[], tmdb_id bigint, status, rating, notes, finished_on date, current_season, current_episode, total_seasons, total_episodes, availability jsonb, availability_updated_at timestamptz, created_at)`. Unik `(user_id, tmdb_id)` bila `tmdb_id` tidak null; check pada `type`, `status`, dan `rating between 1 and 10`.

- **Step 1: Tulis tes pgTAP yang gagal.** Masukkan dua pengguna A dan B ke `auth.users` (uuid tetap), lalu `select plan(5)` dengan:

```sql
select is((select country from profiles where id = :a), 'ID');
-- sebagai B
select is((select count(*)::int from titles), 0);
select throws_ok($$insert into titles(user_id,type,title) values (:a,'film','x')$$, '42501');
-- sebagai A
select throws_ok($$insert into titles(user_id,type,title,tmdb_id) values (:a,'film','y',1),(:a,'film','y',1)$$, '23505');
select throws_ok($$insert into titles(user_id,type,title,rating) values (:a,'film','z',11)$$, '23514');
```

- **Step 2: Jalankan** `supabase db reset && supabase test db`. Expected: gagal karena tabel belum ada.
- **Step 3: Tulis migrasi** sesuai Interfaces. Satu policy RLS per operasi (select, insert, update, delete) dengan `user_id = auth.uid()` (`id = auth.uid()` untuk `profiles`); trigger `handle_new_user()` memakai `security definer`.
- **Step 4: Jalankan ulang** perintah Step 2. Expected: 5 tes lulus.
- **Step 5: Commit** `git add supabase && git commit -m 'feat: skema database dan RLS'`

### Task 2: Logika murni dan tipe data

**Files:**

- Create: `package.json` (berisi `type: module` dan skrip `test: node --test`), `js/types.js`, `js/logic/progress.js`, `js/logic/stats.js`, `js/logic/filters.js`, `js/logic/availability.js`, `js/logic/poster.js`, `js/logic/escape.js`
- Test: `test/helpers.js`, `test/logic/*.test.js`

**Interfaces:**

- Consumes: tidak ada.
- Produces (tipe JSDoc di `js/types.js`): `TitleType = 'film'|'series'`; `Status` (empat nilai); `Platform = {name:string, kind:'subscription'|'rent'|'buy'|'free', link:string|null}`; `Availability = {country:string, platforms:Platform[]}`; `Title` (semua kolom tabel `titles`, dengan `availability: Availability|null`); `NewTitle` = `Title` tanpa `id`, `user_id`, `created_at`, `availability`, `availability_updated_at`; `Filters = {type?, status?, genre?:string, year?:number, minRating?:number, query?:string}`.
- Produces (fungsi): `formatProgress(t: Title): string`; `isContinueWatching(t: Title): boolean`; `applyStatusChange(t: Title, next: Status, today: string): Partial<NewTitle>`; `summarize(ts: Title[]): {byStatus: Record<Status,number>, films:number, series:number, averageRating:number|null}`; `filterTitles(ts: Title[], f: Filters): Title[]`; `isAvailabilityStale(t: Title, now: Date, country: string): boolean`; `posterSrc(t: Pick<Title,'poster_url'>): string`; `escapeHtml(s: string): string`; `makeTitle(overrides?: Partial<Title>): Title` (di `test/helpers.js`).

- **Step 1: Tulis tes yang gagal** (satu file per modul), dengan nilai dari spec:

```js
assert.equal(formatProgress(makeTitle({type:'series',current_season:2,current_episode:5,total_seasons:4})), 'S2 E5 dari 4 season');
assert.equal(formatProgress(makeTitle({type:'series',current_season:1,current_episode:3,total_seasons:null})), 'S1 E3');
assert.equal(formatProgress(makeTitle({type:'series',current_season:null,current_episode:null})), 'Belum mulai');
assert.equal(formatProgress(makeTitle({type:'film'})), '');
assert.deepEqual(applyStatusChange(makeTitle({finished_on:null}), 'selesai', '2026-12-03'), {status:'selesai', finished_on:'2026-12-03'});
assert.equal(summarize([]).averageRating, null);
assert.equal(summarize([makeTitle({rating:7}), makeTitle({rating:8}), makeTitle({rating:null})]).averageRating, 7.5);
assert.equal(posterSrc({poster_url:null}), 'img/no-poster.svg');
assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
```

Tambahkan: `filterTitles` menerapkan semua filter sekaligus (AND), `query` tidak peka huruf besar, hasil urut `created_at` terbaru dulu. `isAvailabilityStale` bernilai true untuk `availability: null`, untuk cache berumur 25 jam, dan untuk negara cache yang berbeda dari `country`; false untuk cache 23 jam dengan negara sama.

- **Step 2: Jalankan** `npm test`. Expected: gagal (modul belum ada).
- **Step 3: Implementasikan** fungsi sesuai Interfaces di file masing-masing. `isContinueWatching` benar hanya untuk status `sedang_ditonton`. `applyStatusChange` mengisi `finished_on` dengan `today` hanya saat `next` adalah `selesai` dan `finished_on` masih kosong.
- **Step 4: Jalankan** `npm test`. Expected: semua lulus.
- **Step 5: Commit** `git add . && git commit -m 'feat: logika murni dan tipe data'`

### Task 3: Edge Function pencarian TMDB

**Files:**

- Create: `supabase/functions/_shared/tmdb.js`, `supabase/functions/search-titles/index.ts`, `test/fixtures/tmdb-search.json`, `test/fixtures/tmdb-tv.json`
- Test: `test/functions/tmdb.test.js`

**Interfaces:**

- Consumes: tipe dari Task 2.
- Produces: `yearFrom(date: string|undefined): number|null`; `mapSearchResults(raw): SearchResult[]` dengan `SearchResult = {tmdb_id:number, type:TitleType, title:string, year:number|null, poster_url:string|null, overview:string|null}`; `mapDetails(raw, type: TitleType): Metadata` dengan `Metadata` = `SearchResult` ditambah `genres:string[]`, `total_seasons:number|null`, `total_episodes:number|null`; `handleTmdbRequest(body, fetchFn, token): Promise<{status:number, json:object}>`. Kontrak Edge Function: body `{mode:'search', query}` mengembalikan `{results}`; body `{mode:'details', tmdb_id, type}` mengembalikan `{metadata}`; galat berupa `{error:'bad_request'|'rate_limited'|'upstream'}` dengan status 400, 429, 502. Secret: `TMDB_TOKEN`.

- **Step 1: Ambil fixture nyata** dengan token TMDB (API Read Access Token): `curl -H 'Authorization: Bearer $TMDB_TOKEN' 'https://api.themoviedb.org/3/search/multi?query=inception&language=id-ID'` dan `.../3/tv/1396?language=id-ID`, simpan ke `test/fixtures/`.
- **Step 2: Tulis tes yang gagal:**

```js
const r = mapSearchResults(search);
assert.ok(r.length > 0 && r.every(x => x.type === 'film' || x.type === 'series'));
assert.ok(r.find(x => x.poster_url).poster_url.startsWith('https://image.tmdb.org/t/p/w342/'));
assert.equal(yearFrom('2010-07-16'), 2010);
assert.equal(yearFrom(''), null);
const m = mapDetails(tv, 'series');
assert.equal(typeof m.total_seasons, 'number');
assert.ok(Array.isArray(m.genres));
const res = await handleTmdbRequest({mode:'search', query:'x'}, async () => ({status:429, json: async () => ({})}), 'SECRET');
assert.equal(res.status, 429);
assert.deepEqual(res.json, {error:'rate_limited'});
assert.ok(!JSON.stringify(res).includes('SECRET'));
```

- **Step 3: Jalankan** `npm test`. Expected: gagal.
- **Step 4: Implementasikan** modul `_shared/tmdb.js` sesuai Interfaces: hasil bertipe orang dibuang, `media_type` `movie` jadi `film` dan `tv` jadi `series`, poster memakai ukuran `w342`. Lalu `index.ts` tipis yang membaca body, memanggil `handleTmdbRequest` dengan `fetch` dan `Deno.env.get('TMDB_TOKEN')`, lalu mengembalikan `Response` JSON.
- **Step 5: Jalankan** `npm test`. Expected: lulus. Lalu `supabase functions serve` dan `curl` fungsi dengan `{mode:'search', query:'inception'}`. Expected: status 200 dan `results` tidak kosong.
- **Step 6: Commit** `git add . && git commit -m 'feat: edge function pencarian TMDB'`

### Task 4: Edge Function ketersediaan platform

**Files:**

- Create: `docs/api-notes.md`, `supabase/functions/_shared/availability.js`, `supabase/functions/get-availability/index.ts`, `test/fixtures/availability.json`
- Test: `test/functions/availability.test.js`

**Interfaces:**

- Consumes: `Platform`, `Availability` (Task 2).
- Produces: `mapAvailability(raw, country: string): Availability`; `handleAvailabilityRequest(body:{tmdb_id:number, type:TitleType, country:string}, fetchFn, key): Promise<{status:number, json:object}>`. Kontrak: sukses `{availability}`; galat `{error:'bad_request'|'rate_limited'|'upstream'}` dengan status 400, 429, 502. Secret: `RAPIDAPI_KEY`.

- **Step 1: Verifikasi API.** Baca docs.movieofthenight.com dan halaman harga RapidAPI-nya. Tulis di `docs/api-notes.md`: endpoint pencarian per id TMDB, header yang dibutuhkan, bentuk respons per negara, dan kuota paket gratis. Ambil satu respons nyata ke `test/fixtures/availability.json`. Jika bentuk respons berbeda dari asumsi di Step 2, sesuaikan Step 2 dan `mapAvailability` tanpa mengubah tipe `Platform` dan `Availability`.
- **Step 2: Tulis tes yang gagal:**

```js
const a = mapAvailability(fixture, 'ID');
assert.equal(a.country, 'ID');
assert.ok(a.platforms.every(p => ['subscription','rent','buy','free'].includes(p.kind)));
assert.deepEqual(mapAvailability({}, 'ID'), {country:'ID', platforms:[]});
const dup = {streamingOptions:{ID:[{service:{name:'Netflix'},type:'subscription',link:'a'},{service:{name:'Netflix'},type:'subscription',link:'b'}]}};
assert.equal(mapAvailability(dup, 'ID').platforms.length, 1);
```

Tambahkan satu tes `handleAvailabilityRequest` dengan `fetchFn` palsu yang membalas 429 (seperti Task 3).

- **Step 3: Jalankan** `npm test`. Expected: gagal.
- **Step 4: Implementasikan** `mapAvailability` (platform unik per nama dan jenis) dan `handleAvailabilityRequest`, lalu `index.ts` tipis seperti Task 3.
- **Step 5: Jalankan** `npm test`, lalu `curl` fungsi yang berjalan lokal dengan `{tmdb_id:27205, type:'film', country:'ID'}`. Expected: tes lulus; curl mengembalikan `availability` dengan `country` `ID`.
- **Step 6: Commit** `git add . && git commit -m 'feat: edge function ketersediaan platform'`

### Task 5: Fondasi tampilan dan kerangka halaman

**Files:**

- Create: `css/tokens.css`, `css/base.css`, `css/components.css`, `img/no-poster.svg`, `js/ui/theme.js`, `js/ui/shell.js`, `dashboard.html` (kerangka)

**Interfaces:**

- Consumes: `escapeHtml` (Task 2).
- Produces: `initTheme(): void` dan `toggleTheme(): void` (menyimpan pilihan di `localStorage` kunci `rewind-theme`, dibungkus try/catch); `renderShell(active: 'dashboard'|'koleksi'|'tambah'|'pengaturan'): HTMLElement` yang mengembalikan elemen `<main>` untuk diisi halaman. Token CSS: `--c-900` sampai `--c-100` dari palet.

- **Step 1: Tulis** token warna (gelap bawaan, terang lewat `data-theme='light'`), gaya dasar, dan komponen (sidebar, kartu, grid poster, tombol, form) mengikuti referensi Cloud Dock dan InStudy.
- **Step 2: Implementasikan** `theme.js` dan `shell.js` sesuai Interfaces; sidebar berisi empat tautan, tombol tema, dan tombol keluar.
- **Step 3: Verifikasi manual:** `python3 -m http.server 8080`, buka `http://localhost:8080/dashboard.html`. Expected: latar `#0F2A1D`, sidebar dengan empat tautan, tombol tema mengganti ke tampilan terang dan pilihan bertahan setelah muat ulang.
- **Step 4: Commit** `git add . && git commit -m 'feat: fondasi tampilan dan kerangka halaman'`

### Task 6: Auth, penjaga halaman, landing, dan login/register

**Files:**

- Create: `js/config.js`, `js/supabase.js`, `js/auth.js`, `js/guard.js`, `index.html`, `login.html`
- Test: `test/guard.test.js`

**Interfaces:**

- Consumes: `renderShell` (Task 5).
- Produces: `supabase` (klien, dari CDN dengan versi dipin); `signUp(email, password)` dan `signIn(email, password)` mengembalikan `Promise<{error: string|null}>`; `signOut(): Promise<void>`; `requireSession(deps?: {getSession:()=>Promise<Session|null>, redirect:(url:string)=>void}): Promise<Session|null>` (alihkan ke `login.html` bila tanpa sesi); `redirectIfSignedIn(deps?)` (alihkan ke `dashboard.html`); `handleAuthError(err: {status?:number}|null, redirect): boolean` (true dan alihkan ke `login.html` bila status 401).

- **Step 1: Tulis tes yang gagal:**

```js
let to = null; const redirect = u => { to = u; };
assert.equal(await requireSession({getSession: async () => null, redirect}), null);
assert.equal(to, 'login.html');
to = null;
assert.equal(handleAuthError({status:401}, redirect), true);
assert.equal(to, 'login.html');
assert.equal(handleAuthError({status:500}, redirect), false);
```

- **Step 2: Jalankan** `npm test`. Expected: gagal.
- **Step 3: Implementasikan** `guard.js` dan `auth.js`; `config.js` berisi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` dari proyek Supabase (kunci anon memang publik, aman karena RLS).
- **Step 4: Jalankan** `npm test`. Expected: lulus.
- **Step 5: Bangun halaman.** `index.html`: pengenalan singkat, tombol daftar dan masuk, footer atribusi TMDB. `login.html`: dua tab (masuk, daftar), pesan galat berbahasa Indonesia, `redirectIfSignedIn` saat dimuat, sukses masuk menuju `dashboard.html`. `dashboard.html` memanggil `requireSession` di awal.
- **Step 6: Verifikasi manual:** buka `login.html`, daftar akun (matikan konfirmasi email di pengaturan Auth Supabase untuk pengembangan), masuk. Expected: berpindah ke `dashboard.html`. Buka `dashboard.html` setelah keluar. Expected: dialihkan ke `login.html`.
- **Step 7: Commit** `git add . && git commit -m 'feat: auth, penjaga halaman, landing, login'`

### Task 7: Lapisan data dan halaman Koleksi

**Files:**

- Create: `js/titles.js`, `js/profile.js`, `js/ui/grid.js`, `js/pages/koleksi.js`, `koleksi.html`
- Test: `test/ui/grid.test.js`

**Interfaces:**

- Consumes: `supabase`, `handleAuthError` (Task 6); `filterTitles`, `formatProgress`, `posterSrc`, `escapeHtml`, `makeTitle` (Task 2).
- Produces: `listTitles(): Promise<Title[]>`; `getTitle(id: string): Promise<Title|null>`; `addTitle(m: NewTitle): Promise<{title: Title|null, error: null|'duplicate'|'unknown'}>` (kode galat `23505` jadi `duplicate`); `updateTitle(id: string, patch: Partial<NewTitle & {availability: Availability, availability_updated_at: string}>): Promise<Title>`; `deleteTitle(id: string): Promise<void>`; `getProfile(): Promise<{display_name:string|null, country:string}>`; `updateProfile(patch): Promise<void>`; `gridHtml(ts: Title[]): string`.

- **Step 1: Tulis tes yang gagal:**

```js
assert.ok(gridHtml([]).includes('Belum ada judul'));
assert.ok(!gridHtml([makeTitle({title:'<script>x</script>'})]).includes('<script>'));
assert.ok(gridHtml([makeTitle({poster_url:null})]).includes('img/no-poster.svg'));
```

- **Step 2: Jalankan** `npm test`. Expected: gagal.
- **Step 3: Implementasikan** `gridHtml` (kartu berisi poster, judul, tahun, status, rating, `formatProgress`; setiap teks lewat `escapeHtml`), lalu fungsi data di `titles.js` dan `profile.js`. Galat dari Supabase diteruskan ke `handleAuthError`.
- **Step 4: Jalankan** `npm test`. Expected: lulus.
- **Step 5: Bangun** `koleksi.html` dengan kotak pencarian dan filter tipe, status, genre, tahun, rating minimum, memakai `filterTitles`; klik kartu menuju `detail.html?id=<id>`.
- **Step 6: Verifikasi manual:** masuk dengan akun baru, buka `koleksi.html`. Expected: tampil “Belum ada judul”. Tambahkan satu baris lewat Table Editor Supabase untuk akun itu. Expected: kartunya muncul dan filter menyaringnya.
- **Step 7: Commit** `git add . && git commit -m 'feat: lapisan data dan halaman koleksi'`

### Task 8: Halaman Tambah judul (pencarian otomatis dan manual)

**Files:**

- Create: `js/search.js`, `js/pages/tambah.js`, `tambah.html`
- Test: `test/search.test.js`

**Interfaces:**

- Consumes: `addTitle` (Task 7); fungsi `search-titles` (Task 3); `supabase.functions.invoke` sebagai `invoke`.
- Produces: `runSearch(invoke: (name:string, body:object)=>Promise<{data?:any, error?:any}>, query: string): Promise<{results: SearchResult[], error: null|'rate_limited'|'upstream'}>`; `fetchMetadata(invoke, tmdb_id: number, type: TitleType): Promise<Metadata|null>`; `errorMessage(code: 'duplicate'|'rate_limited'|'upstream'|'unknown'): string`.

- **Step 1: Tulis tes yang gagal:**

```js
const ok = await runSearch(async () => ({data:{results:[{tmdb_id:1}]}}), 'dark');
assert.equal(ok.error, null);
assert.equal(ok.results.length, 1);
const limited = await runSearch(async () => ({error:{context:{status:429}}}), 'dark');
assert.deepEqual(limited, {results:[], error:'rate_limited'});
assert.equal(errorMessage('duplicate'), 'Sudah ada di koleksimu');
```

- **Step 2: Jalankan** `npm test`. Expected: gagal.
- **Step 3: Implementasikan** `search.js` dan `errorMessage` (pesan berbahasa Indonesia untuk keempat kode).
- **Step 4: Jalankan** `npm test`. Expected: lulus.
- **Step 5: Bangun** `tambah.html`**:** kotak pencarian dengan jeda ketik, daftar hasil berposter; memilih hasil memanggil `fetchMetadata` lalu `addTitle` dengan status `mau_ditonton`. Tautan “Tidak ketemu? Isi manual” selalu terlihat dan membuka form (tipe, judul, tahun, tautan poster, sinopsis, genre). Saat galat, tampilkan `errorMessage` dan biarkan form manual terbuka. Footer atribusi TMDB.
- **Step 6: Verifikasi manual:** cari “inception”, pilih hasilnya. Expected: judul muncul di Koleksi dengan poster. Tambahkan lagi judul yang sama. Expected: pesan “Sudah ada di koleksimu”. Isi form manual dengan judul `<b>tes</b>`. Expected: tampil sebagai teks apa adanya di Koleksi.
- **Step 7: Commit** `git add . && git commit -m 'feat: halaman tambah judul'`

### Task 9: Halaman Detail dan badge ketersediaan

**Files:**

- Create: `js/availability.js`, `js/pages/detail.js`, `detail.html`
- Test: `test/availability.test.js`

**Interfaces:**

- Consumes: `getTitle`, `updateTitle`, `deleteTitle`, `getProfile` (Task 7); `isAvailabilityStale`, `applyStatusChange`, `formatProgress` (Task 2); fungsi `get-availability` (Task 4).
- Produces: `ensureAvailability(t: Title, country: string, invoke, now?: Date): Promise<Availability|null>`: mengembalikan cache bila segar; bila usang dan `tmdb_id` ada, memanggil fungsi lalu menyimpan lewat `updateTitle` (`availability`, `availability_updated_at`); bila `tmdb_id` null mengembalikan null tanpa memanggil; bila pemanggilan gagal mengembalikan cache lama.

- **Step 1: Tulis tes yang gagal** dengan `invoke` palsu yang menghitung panggilan: cache segar (negara sama) tidak memanggil; cache 25 jam atau negara berbeda memanggil tepat sekali dan mengembalikan hasilnya; `tmdb_id: null` mengembalikan null tanpa panggilan; `invoke` yang mengembalikan galat mengembalikan `t.availability` lama.
- **Step 2: Jalankan** `npm test`. Expected: gagal.
- **Step 3: Implementasikan** `ensureAvailability` sesuai Interfaces.
- **Step 4: Jalankan** `npm test`. Expected: lulus.
- **Step 5: Bangun** `detail.html`**:** poster, sinopsis, status, rating 1 sampai 10, catatan, season dan episode saat ini (hanya untuk series), badge platform dari `ensureAvailability`, tombol simpan dan hapus (dengan konfirmasi). Perubahan status memakai `applyStatusChange` dengan tanggal hari ini.
- **Step 6: Verifikasi manual:** buka judul dari Koleksi, ubah status ke selesai dan beri rating. Expected: tersimpan setelah muat ulang dan `finished_on` terisi hari ini. Expected: badge platform tampil untuk judul ber-`tmdb_id`, dan buka ulang dalam sehari tidak memanggil fungsi lagi (cek tab Network).
- **Step 7: Commit** `git add . && git commit -m 'feat: halaman detail dan badge ketersediaan'`

### Task 10: Dashboard

**Files:**

- Modify: `dashboard.html`
- Create: `js/pages/dashboard.js`

**Interfaces:**

- Consumes: `listTitles` (Task 7); `summarize`, `isContinueWatching`, `filterTitles`, `formatProgress` (Task 2); `gridHtml` (Task 7).
- Produces: tidak ada (halaman akhir).

- **Step 1: Implementasikan** dashboard: rak “Lanjut nonton” (`isContinueWatching`, memakai `formatProgress`), kartu ringkasan dari `summarize` (jumlah per status, film dan series, rata-rata rating; tampil “-” bila `null`), dan daftar lima judul terbaru dari `filterTitles(ts, {}).slice(0, 5)`. Keadaan kosong menampilkan ajakan ke halaman Tambah.
- **Step 2: Jalankan** `npm test`. Expected: semua tes lama tetap lulus.
- **Step 3: Verifikasi manual:** akun kosong menampilkan ajakan dan “-” untuk rata-rata; setelah menambah beberapa judul dengan status berbeda, angka ringkasan dan rak “Lanjut nonton” sesuai.
- **Step 4: Commit** `git add . && git commit -m 'feat: dashboard'`

### Task 11: Pengaturan dan rilis

**Files:**

- Create: `pengaturan.html`, `js/pages/pengaturan.js`, `README.md`

**Interfaces:**

- Consumes: `getProfile`, `updateProfile` (Task 7).
- Produces: tidak ada.

- **Step 1: Implementasikan** halaman Pengaturan: nama tampilan dan pilihan negara (kode dua huruf, bawaan `ID`); mengganti negara membuat badge di halaman Detail diperbarui lewat aturan cache Task 9.
- **Step 2: Tulis** `README.md`**:** cara menjalankan lokal (`python3 -m http.server 8080`), mengisi `js/config.js`, mengisi secret (`supabase secrets set TMDB_TOKEN=... RAPIDAPI_KEY=...`), men-deploy fungsi (`supabase functions deploy search-titles get-availability`), dan menjalankan tes.
- **Step 3: Deploy** fungsi dan situs statis (Netlify, Vercel, atau GitHub Pages). Atur Site URL dan Redirect URL di pengaturan Auth Supabase ke alamat situs.
- **Step 4: Verifikasi di situs yang sudah rilis:** daftar, masuk, cari dan tambah judul, ubah progres, ganti negara. Expected: semua berjalan. Jalankan `grep -r '<potongan token TMDB>' . --exclude-dir=.git`. Expected: tidak ada hasil.
- **Step 5: Commit** `git add . && git commit -m 'feat: pengaturan, dokumentasi, rilis'`