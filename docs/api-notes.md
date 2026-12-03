# Catatan API — Streaming Availability (Movie of the Night)

Ditulis 2026-12-03 dari dokumentasi publik https://docs.movieofthenight.com tanpa memanggil API (key RapidAPI belum tersedia). Bagian bertanda **[VERIFIKASI]** wajib dicek dengan key nyata sebelum rilis.

## Host dan autentikasi

- Base URL lewat RapidAPI: `https://streaming-availability.p.rapidapi.com`
- Header wajib tiap request:
  - `X-RapidAPI-Key: <RAPIDAPI_KEY>` — hanya secret Supabase, tidak pernah ke browser.
  - `X-RapidAPI-Host: streaming-availability.p.rapidapi.com`

## Endpoint yang dipakai

### Detail satu judul

`GET /shows/{id}?country=ID&output_language=en`

- `id`: IMDb ID (`tt...`) atau TMDB ID berprefiks, mis. `tmdb:movie:27205` / `tmdb:tv:1396`.
- `country`: kode negara dua huruf ISO 3166-1 alpha-2, huruf besar (`ID`, `US`).
- `output_language`: bahasa nama service, mis. `en`.

**[VERIFIKASI]** `get-availability` memakai path `/shows/movie/{tmdb_id}` dan `/shows/tv/{tmdb_id}`. Pastikan API menerima bentuk ini; bila tidak, ubah ke `/shows/tmdb:movie:{tmdb_id}` (atau `tmdb:tv:` untuk series).

### Cari berdasarkan judul (varian)

`GET /shows/search/title?title=<judul>&country=ID&output_language=en&show_type=movie|series`

Dipakai bila hanya ada judul, bukan `tmdb_id`. Hasilnya berisi `id` yang bisa diteruskan ke endpoint detail. Belum dipakai di Task 4.

## Bentuk respons

```json
{
  "streamingOptions": {
    "ID": [
      {
        "service": { "id": "netflix", "name": "Netflix", "homePage": "...", "logo": "..." },
        "type": "subscription",
        "link": "https://...",
        "quality": "hd",
        "audios": [{ "language": "en", "region": "..." }],
        "subtitles": [{ "language": "id", "region": "..." }],
        "price": null,
        "leaving": null,
        "availableSince": null
      }
    ]
  }
}
```

- `streamingOptions` adalah objek berkunci kode negara huruf besar; negara yang tidak diminta tidak muncul.
- `type` yang relevan: `subscription`, `rent`, `buy`, `free`. Nilai lain (mis. `addon`) dibuang oleh `mapAvailability`.
- `link` bisa `null`; `service.name` bisa kosong dan opsinya dibuang.
- Satu judul bisa punya beberapa opsi untuk service dan jenis yang sama; `mapAvailability` menyimpan yang pertama per `(name, kind)`.

## Kuota

- Paket gratis RapidAPI untuk API ini sekitar **500 request/bulan** (approx). **[VERIFIKASI]** cek halaman pricing RapidAPI; kuota dan harga bisa berubah.
- Respons `429` berarti kuota habis. Edge Function memetakan ke `{error:'rate_limited'}` (HTTP 429); frontend harus tetap menawarkan form manual.

## Yang perlu diverifikasi manual

- [ ] Bentuk path `/shows/movie/{tmdb_id}` vs `/shows/tmdb:movie:{tmdb_id}`.
- [ ] Nama field persis pada respons nyata (`streamingOptions`, `service.name`, `type`, `link`).
- [ ] Kuota dan harga paket gratis RapidAPI.
- [ ] Perilaku `output_language` terhadap nama service.
