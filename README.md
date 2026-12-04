# 🎬 Rewind

**Catat semua yang kamu tonton.** Rewind adalah pelacak film dan series pribadi: simpan judul yang mau ditonton, lacak progres season dan episode, beri rating, dan lihat di mana judul itu bisa ditonton di Indonesia.

🌐 **Live:** https://rewind-tracker.vercel.app/

## ✨ Fitur

- **Koleksi berposter** — judul, status, rating, dan catatan dalam satu koleksi
- **Lanjut nonton** — lacak season dan episode supaya gampang lanjutin series
- **Tersedia di mana?** — cek ketersediaan streaming (langganan, sewa, beli) di Indonesia
- **Cari dari TMDB** — tambah judul langsung dari database TMDB, atau isi manual
- **Rating 1–10** — plus catatan pribadi di tiap judul
- **Akun pribadi** — daftar dan masuk dengan email, datamu terpisah per akun

## 🛠️ Teknologi

- HTML, CSS, dan JavaScript biasa (ES modules, tanpa build step)
- [Supabase](https://supabase.com) — Auth dan database (Row Level Security melindungi data tiap pengguna)
- [TMDB API](https://www.themoviedb.org/documentation/api) — data film dan series
- Edge Functions (Supabase/Deno) — `search-titles` dan `get-availability`
- Deploy: [Vercel](https://vercel.com)

## 🚀 Menjalankan lokal

```powershell
python -m http.server 8080
```

Buka http://localhost:8080/index.html.

## ⚙️ Konfigurasi

1. Buat proyek di [supabase.com](https://supabase.com).
2. Isi `js/config.js`:

```js
export const SUPABASE_URL = 'https://<proyek>.supabase.co';
export const SUPABASE_ANON_KEY = '<anon key>';
```

Kunci anon memang publik; RLS melindungi data tiap pengguna.

3. Jalankan migrasi `supabase/migrations/0001_init.sql` di SQL Editor, atau `supabase db push` bila memakai Supabase CLI.
4. (Pengembangan) Matikan konfirmasi email di Authentication → Providers → Email, agar daftar langsung bisa masuk.

### Secret Edge Function

```powershell
supabase secrets set TMDB_TOKEN=<token>
supabase functions deploy search-titles get-availability
```

## 🧪 Tes

```powershell
npm test
```

Tes logika murni dan pemetaan API berjalan dengan `node --test` (tanpa jaringan).
Tes database (pgTAP) butuh Docker + Supabase CLI:

```powershell
supabase db reset
supabase test db
```

## 📄 Halaman

| Berkas | Isi |
| --- | --- |
| `index.html` | Landing |
| `login.html` | Masuk / daftar |
| `dashboard.html` | Ringkasan + lanjut nonton |
| `koleksi.html` | Grid koleksi + filter |
| `tambah.html` | Cari TMDB + form manual |
| `detail.html` | Detail, status, rating, ketersediaan |
| `pengaturan.html` | Nama tampilan + negara |

## ☁️ Deploy

Situs statis: Vercel, Netlify, atau GitHub Pages. Atur Site URL dan Redirect URL di Supabase → Authentication → URL Configuration ke alamat situs.

---

Data dari TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
