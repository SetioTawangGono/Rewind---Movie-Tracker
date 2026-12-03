import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTitle } from '../helpers.js';
import { summarize } from '../../js/logic/stats.js';

test('summarize koleksi kosong', () => {
  assert.deepEqual(summarize([]), {
    byStatus: { mau_ditonton: 0, sedang_ditonton: 0, selesai: 0, dihentikan: 0 },
    films: 0,
    series: 0,
    averageRating: null,
  });
});

test('summarize menghitung status, tipe, dan rata-rata rating', () => {
  const ts = [
    makeTitle({ type: 'film', status: 'selesai', rating: 7 }),
    makeTitle({ type: 'series', status: 'sedang_ditonton', rating: 8 }),
    makeTitle({ type: 'film', status: 'mau_ditonton', rating: null }),
    makeTitle({ type: 'series', status: 'selesai', rating: null }),
  ];
  const s = summarize(ts);
  assert.deepEqual(s.byStatus, { mau_ditonton: 1, sedang_ditonton: 1, selesai: 2, dihentikan: 0 });
  assert.equal(s.films, 2);
  assert.equal(s.series, 2);
  assert.equal(s.averageRating, 7.5);
});

test('summarize mengabaikan rating kosong pada rata-rata', () => {
  assert.equal(summarize([makeTitle({ rating: null })]).averageRating, null);
});

test('summarize mengabaikan rating NaN', () => {
  assert.equal(summarize([makeTitle({ rating: NaN })]).averageRating, null);
  assert.equal(summarize([makeTitle({ rating: 5 }), makeTitle({ rating: NaN })]).averageRating, 5);
});
