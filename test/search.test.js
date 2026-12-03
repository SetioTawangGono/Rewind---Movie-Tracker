import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runSearch, fetchMetadata, errorMessage } from '../js/search.js';

test('runSearch sukses mengembalikan hasil', async () => {
  const ok = await runSearch(async () => ({ data: { results: [{ tmdb_id: 1 }] } }), 'dark');
  assert.equal(ok.error, null);
  assert.equal(ok.results.length, 1);
});

test('runSearch 429 menjadi rate_limited', async () => {
  const limited = await runSearch(async () => ({ error: { context: { status: 429 } } }), 'dark');
  assert.deepEqual(limited, { results: [], error: 'rate_limited' });
});

test('runSearch galat lain menjadi upstream', async () => {
  const failed = await runSearch(async () => ({ error: { context: { status: 500 } } }), 'dark');
  assert.deepEqual(failed, { results: [], error: 'upstream' });
});

test('runSearch 401 menjadi unauthorized', async () => {
  const expired = await runSearch(async () => ({ error: { context: { status: 401 } } }), 'dark');
  assert.deepEqual(expired, { results: [], error: 'unauthorized' });
});

test('runSearch query kosong tidak memanggil invoke', async () => {
  let calls = 0;
  const empty = await runSearch(async () => {
    calls += 1;
    return { data: { results: [] } };
  }, '   ');
  assert.deepEqual(empty, { results: [], error: null });
  assert.equal(calls, 0);
});

test('fetchMetadata mengembalikan null saat galat', async () => {
  assert.equal(await fetchMetadata(async () => ({ error: { status: 500 } }), 1, 'film'), null);
});

test('fetchMetadata mengembalikan metadata saat sukses', async () => {
  let args = null;
  const md = await fetchMetadata(async (name, body) => {
    args = [name, body];
    return { data: { metadata: { tmdb_id: 1, title: 'Inception' } } };
  }, 1, 'film');
  assert.deepEqual(md, { tmdb_id: 1, title: 'Inception' });
  assert.deepEqual(args, ['search-titles', { mode: 'details', tmdb_id: 1, type: 'film' }]);
});

test('errorMessage untuk keempat kode', () => {
  assert.equal(errorMessage('duplicate'), 'Sudah ada di koleksimu');
  assert.equal(errorMessage('rate_limited'), 'Kuota pencarian habis untuk sekarang. Kamu tetap bisa mengisi manual.');
  assert.equal(errorMessage('upstream'), 'Pencarian sedang bermasalah. Kamu tetap bisa mengisi manual.');
  assert.equal(errorMessage('unknown'), 'Terjadi kesalahan. Coba lagi.');
});
