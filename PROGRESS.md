# Progress

- [ ] Task 1: Skema database dan RLS
- [ ] Task 2: Logika murni dan tipe data
- [ ] Task 3: Edge Function pencarian TMDB
- [ ] Task 4: Edge Function ketersediaan platform
- [ ] Task 5: Fondasi tampilan dan kerangka halaman
- [ ] Task 6: Auth, penjaga halaman, landing, login/register
- [ ] Task 7: Lapisan data dan halaman Koleksi
- [ ] Task 8: Halaman Tambah judul
- [ ] Task 9: Halaman Detail dan badge ketersediaan
- [ ] Task 10: Dashboard
- [ ] Task 11: Pengaturan dan rilis

## Notes

- Figma design: `design/*.png` (10 screen + Komponen). Frame list: 01-Landing, 02a-Masuk, 02b-Daftar, 03-Dashboard, 03b-Dashboard-Terang, 04-Koleksi, 04b-Koleksi-Kosong, 05-Tambah, 06-Detail, 07-Pengaturan.
- Design observations:
  - Sidebar kiri: logo Rewind (panah), nav Dashboard/Koleksi/Tambah judul/Pengaturan, footer: toggle "Tema gelap"/"Tema terang" + "Keluar".
  - Nav aktif = pill background terang; nav non-aktif = teks saja.
  - Dark default. Sidebar dark pakai `--c-700` (#375534-ish), main bg lebih gelap (#0F2A1D).
  - Landing: hero center, tombol "MulaI gratis" + "Masuk" link, preview dashboard mock, 3 feature cards, footer TMDB.
  - Progress format: "S2 E5 dari 4 season", "S1 E7 dari 2 season".
  - Rating: bintang + angka. "-" bila null.
  - Detail: poster kiri, judul+meta+status+rating(1-10 pills)+catatan+season/episode, badge platform "Nama · Jenis", "Diperbarui hari ini", tombol Simpan + Hapus (merah).
  - Tambah: search box besar, panel hasil kiri, form manual kanan, pesan error merah "Kuota pencarian habis..." / hijau "Sudah ada di koleksimu".
