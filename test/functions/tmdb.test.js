import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  yearFrom,
  mapSearchResults,
  mapDetails,
  handleTmdbRequest,
} from '../../supabase/functions/_shared/tmdb.js';

function load(name) {
  return JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));
}

const search = load('tmdb-search.json');
const tv = load('tmdb-tv.json');

function fakeFetch(status, data) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    return { status, json: async () => data };
  };
  fn.calls = calls;
  return fn;
}

test('yearFrom mengambil 4 digit awal atau null', () => {
  assert.equal(yearFrom('2010-07-16'), 2010);
  assert.equal(yearFrom(''), null);
  assert.equal(yearFrom(undefined), null);
  assert.equal(yearFrom(null), null);
  assert.equal(yearFrom('abcd'), null);
  assert.equal(yearFrom('202-01-15'), null);
});

test('mapSearchResults membuang person dan memetakan movie/tv', () => {
  const r = mapSearchResults(search);
  assert.equal(r.length, 2);
  assert.ok(r.every((x) => x.type === 'film' || x.type === 'series'));
  assert.deepEqual(r.map((x) => x.tmdb_id), [27205, 1396]);
  assert.equal(r[0].type, 'film');
  assert.equal(r[0].title, 'Inception');
  assert.equal(r[0].year, 2010);
  assert.equal(r[1].type, 'series');
  assert.equal(r[1].title, 'Breaking Bad');
  assert.equal(r[1].year, 2008);
  assert.ok(!r.some((x) => x.title === 'Some Actor'));
});

test('mapSearchResults memakai poster w342 dan null bila tidak ada', () => {
  const r = mapSearchResults(search);
  assert.equal(r[0].poster_url, 'https://image.tmdb.org/t/p/w342/x.jpg');
  assert.ok(r[0].poster_url.startsWith('https://image.tmdb.org/t/p/w342/'));
  const [noPoster] = mapSearchResults({
    results: [{ id: 1, media_type: 'movie', title: 'Tanpa Poster', release_date: '', poster_path: null }],
  });
  assert.equal(noPoster.poster_url, null);
  assert.equal(noPoster.year, null);
  assert.equal(noPoster.overview, null);
});

test('mapDetails series mengisi genres dan jumlah season/episode', () => {
  const m = mapDetails(tv, 'series');
  assert.equal(m.tmdb_id, 1396);
  assert.equal(m.type, 'series');
  assert.equal(m.title, 'Breaking Bad');
  assert.equal(m.year, 2008);
  assert.equal(m.poster_url, 'https://image.tmdb.org/t/p/w342/y.jpg');
  assert.deepEqual(m.genres, ['Drama']);
  assert.equal(typeof m.total_seasons, 'number');
  assert.equal(m.total_seasons, 5);
  assert.equal(m.total_episodes, 62);
});

test('mapDetails film mengosongkan jumlah season/episode', () => {
  const m = mapDetails(
    { id: 27205, title: 'Inception', release_date: '2010-07-16', poster_path: '/x.jpg', genres: [{ id: 28, name: 'Action' }] },
    'film',
  );
  assert.equal(m.type, 'film');
  assert.equal(m.total_seasons, null);
  assert.equal(m.total_episodes, null);
  assert.deepEqual(m.genres, ['Action']);
});

test('handleTmdbRequest search memanggil API dan memetakan hasil', async () => {
  const fn = fakeFetch(200, search);
  const res = await handleTmdbRequest({ mode: 'search', query: 'inception & co' }, fn, 'SECRET');
  assert.equal(res.status, 200);
  assert.equal(res.json.results.length, 2);
  assert.equal(fn.calls[0].url, 'https://api.themoviedb.org/3/search/multi?query=inception%20%26%20co&language=id-ID');
  assert.equal(fn.calls[0].init.headers.Authorization, 'Bearer SECRET');
});

test('handleTmdbRequest details memanggil endpoint tv dan mengembalikan metadata', async () => {
  const fn = fakeFetch(200, tv);
  const res = await handleTmdbRequest({ mode: 'details', tmdb_id: 1396, type: 'series' }, fn, 'SECRET');
  assert.equal(res.status, 200);
  assert.equal(res.json.metadata.total_seasons, 5);
  assert.equal(fn.calls[0].url, 'https://api.themoviedb.org/3/tv/1396?language=id-ID');
});

test('handleTmdbRequest details film memakai endpoint movie', async () => {
  const fn = fakeFetch(200, { id: 27205, title: 'Inception', release_date: '2010-07-16' });
  const res = await handleTmdbRequest({ mode: 'details', tmdb_id: 27205, type: 'film' }, fn, 'SECRET');
  assert.equal(res.status, 200);
  assert.equal(fn.calls[0].url, 'https://api.themoviedb.org/3/movie/27205?language=id-ID');
  assert.equal(res.json.metadata.total_seasons, null);
});

test('handleTmdbRequest menolak input tidak valid dengan 400', async () => {
  const bad = [
    { mode: 'search', query: '' },
    { mode: 'search', query: '   ' },
    { mode: 'details', tmdb_id: 'abc', type: 'film' },
    { mode: 'details', tmdb_id: 0, type: 'film' },
    { mode: 'details', tmdb_id: 1396, type: 'person' },
    { mode: 'nope' },
  ];
  for (const body of bad) {
    const res = await handleTmdbRequest(body, fakeFetch(200, {}), 'SECRET');
    assert.equal(res.status, 400);
    assert.deepEqual(res.json, { error: 'bad_request' });
  }
});

test('handleTmdbRequest memetakan 429 dan galat upstream', async () => {
  const rate = await handleTmdbRequest({ mode: 'search', query: 'x' }, fakeFetch(429, {}), 'SECRET');
  assert.equal(rate.status, 429);
  assert.deepEqual(rate.json, { error: 'rate_limited' });

  const up = await handleTmdbRequest({ mode: 'search', query: 'x' }, fakeFetch(500, {}), 'SECRET');
  assert.equal(up.status, 502);
  assert.deepEqual(up.json, { error: 'upstream' });
});

test('handleTmdbRequest tidak membocorkan token', async () => {
  const res = await handleTmdbRequest({ mode: 'search', query: 'x' }, fakeFetch(200, search), 'SECRET');
  assert.ok(!JSON.stringify(res).includes('SECRET'));
});

test('handleTmdbRequest fetch melempar jadi upstream', async () => {
  const res = await handleTmdbRequest(
    { mode: 'search', query: 'x' },
    async () => { throw new Error('jaringan'); },
    'SECRET',
  );
  assert.equal(res.status, 502);
  assert.deepEqual(res.json, { error: 'upstream' });
});

test('handleTmdbRequest body rusak jadi upstream', async () => {
  const res = await handleTmdbRequest(
    { mode: 'search', query: 'x' },
    async () => ({ status: 200, json: async () => { throw new Error('bukan json'); } }),
    'SECRET',
  );
  assert.equal(res.status, 502);
});
