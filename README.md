# Rewind

Pelacak film dan series pribadi. HTML, CSS, dan JavaScript biasa (ES modules) + Supabase.

## Menjalankan lokal

```powershell
python -m http.server 8080
```

Buka <http://localhost:8080/index.html>.

## Konfigurasi

1. Buat proyek di <https://supabase.com>.
2. Isi `js/config.js`:

```js
export const SUPABASE_URL = 'https://<proyek>.supabase.co';
export const SUPABASE_ANON_KEY = '<anon key>';
```

Kunci anon memang publik; RLS melindungi data tiap pengguna.

3. Jalankan migrasi `supabase/migrations/0001_init.sql` di SQL Editor, atau `supabase db push` bila memakai Supabase CLI.
4. (Pengembangan) Matikan konfirmasi email di Authentication → Providers → Email, agar daftar langsung bisa masuk.

## Secret Edge Function

```powershell
supabase secrets set TMDB_TOKEN=<token TMDB v3> RAPIDAPI_KEY=<key RapidAPI Movie of the Night>
supabase functions deploy search-titles get-availability
```

## Tes

```powershell
npm test
```

Tes logika murni dan pemetaan API berjalan dengan `node --test` (tanpa jaringan).
Tes database (pgTAP) butuh Docker + Supabase CLI:

```powershell
supabase db reset
supabase test db
```

## Halaman

| Berkas | Isi |
| --- | --- |
| `index.html` | Landing |
| `login.html` | Masuk / daftar |
| `dashboard.html` | Ringkasan + lanjut nonton |
| `koleksi.html` | Grid koleksi + filter |
| `tambah.html` | Cari TMDB + form manual |
| `detail.html` | Detail, status, rating, ketersediaan |
| `pengaturan.html` | Nama tampilan + negara |

## Deploy

Situs statis: Netlify, Vercel, atau GitHub Pages. Atur Site URL dan Redirect URL di Supabase → Authentication → URL Configuration ke alamat situs.

Data dari TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
