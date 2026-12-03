import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTitle } from '../helpers.js';
import { gridHtml } from '../../js/ui/grid.js';

test('gridHtml kosong menampilkan "Belum ada judul"', () => {
  assert.ok(gridHtml([]).includes('Belum ada judul'));
});

test('gridHtml tidak membocorkan HTML dari judul', () => {
  const html = gridHtml([makeTitle({ title: '<script>x</script>' })]);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('gridHtml memakai poster bawaan bila poster_url null', () => {
  assert.ok(gridHtml([makeTitle({ poster_url: null })]).includes('img/no-poster.svg'));
});

test('gridHtml menampilkan tahun, chip status, dan rating', () => {
  const html = gridHtml([makeTitle({ year: 2010, status: 'selesai', rating: 9 })]);
  assert.ok(html.includes('2010'));
  assert.ok(html.includes('Selesai'));
  assert.ok(html.includes('★ 9'));
});

test('gridHtml menampilkan rating kosong sebagai -', () => {
  const html = gridHtml([makeTitle({ rating: null })]);
  assert.ok(html.includes('<span>-</span>'));
});

test('gridHtml menampilkan formatProgress untuk series', () => {
  const html = gridHtml([
    makeTitle({ type: 'series', current_season: 2, current_episode: 5, total_seasons: 4 }),
  ]);
  assert.ok(html.includes('S2 E5 dari 4 season'));
});

test('gridHtml menautkan kartu ke detail.html', () => {
  assert.ok(gridHtml([makeTitle({ id: 'abc' })]).includes('href="detail.html?id=abc"'));
});
