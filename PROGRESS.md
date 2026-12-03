# Progress

- [x] Task 1: Skema database dan RLS
- [x] Task 2: Logika murni dan tipe data
- [x] Task 3: Edge Function pencarian TMDB
- [x] Task 4: Edge Function ketersediaan platform
- [x] Task 5: Fondasi tampilan dan kerangka halaman
- [x] Task 6: Auth, penjaga halaman, landing, login/register
- [x] Task 7: Lapisan data dan halaman Koleksi
- [x] Task 8: Halaman Tambah judul
- [x] Task 9: Halaman Detail dan badge ketersediaan
- [x] Task 10: Dashboard
- [x] Task 11: Pengaturan dan dokumentasi

**Status tes:** 84 lulus, 0 gagal (`npm test`).

## Belum bisa diverifikasi di mesin ini

- pgTAP (`supabase db reset && supabase test db`) — Docker & Supabase CLI tidak terpasang.
- Edge Function live (`supabase functions serve`) — Deno & token tidak ada.
- Koneksi Supabase asli — `js/config.js` masih placeholder.
- Deploy + verifikasi rilis (Task 11 Step 3-4).

## Catatan desain (Figma)

`design/*.png`: 01-Landing, 02a-Masuk, 02b-Daftar, 03-Dashboard, 03b-Dashboard-Terang, 04-Koleksi, 04b-Koleksi-Kosong, 05-Tambah, 06-Detail, 07-Pengaturan, Komponen.
Palet: `#0F2A1D`, `#375534`, `#6B9071`, `#AEC3B0`, `#E3EED4`; gelap bawaan, terang via `data-theme='light'`.
