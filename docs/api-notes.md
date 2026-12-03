# Catatan API

## TMDB (v3)

- Base: `https://api.themoviedb.org/3`
- Auth: header `Authorization: Bearer <TMDB_TOKEN>` — pakai **API Read Access Token** (bukan API Key v3).
- Endpoint yang dipakai:
  - `GET /search/multi?query=<q>&language=id-ID` → `results[]` dengan `media_type` (`movie`/`tv`/`person`).
  - `GET /movie/{id}?language=id-ID` dan `GET /tv/{id}?language=id-ID` → detail + `genres[]`, `number_of_seasons`, `number_of_episodes`.
- Poster: `https://image.tmdb.org/t/p/w342<poster_path>`.
- Galat: 401 = token salah/kosong; 429 = kuota.

## Streaming Availability (Movie of the Night)

Dua cara autentikasi, dipilih otomatis dari awalan kunci:

| Kunci | Base URL | Header |
| --- | --- | --- |
| `motn-key-...` (developers.movieofthenight.com) | `https://api.movieofthenight.com/v4` | `X-API-Key` |
| kunci RapidAPI | `https://streaming-availability.p.rapidapi.com` | `X-RapidAPI-Key` + `X-RapidAPI-Host` |

- Endpoint: `GET /shows/movie/{tmdb_id}?country=<cc>` dan `GET /shows/tv/{tmdb_id}?country=<cc>`.
  - `{cc}` **huruf kecil** untuk API v4 (mis. `id`).
- Bentuk respons: `{ streamingOptions: { "<cc>": [ { service: {name, homePage, imageSet}, type, link, quality, price } ] } }`
  - `type` ∈ `subscription | rent | buy | free`.
  - Kunci negara bisa huruf kecil (v4) — kode membaca keduanya.
- Kuota paket gratis ada batas bulanan; lihat dashboard developers.movieofthenight.com.

Diverifikasi live 3 Des 2026: `get-availability` untuk Inception (tmdb 27205, ID) → Netflix (langganan), Apple TV (sewa, beli).
