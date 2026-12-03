import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTitle } from '../helpers.js';
import { formatProgress, isContinueWatching } from '../../js/logic/progress.js';

test('formatProgress series dengan total season', () => {
  const t = makeTitle({ type: 'series', current_season: 2, current_episode: 5, total_seasons: 4 });
  assert.equal(formatProgress(t), 'S2 E5 dari 4 season');
});

test('formatProgress series tanpa total season', () => {
  const t = makeTitle({ type: 'series', current_season: 1, current_episode: 3, total_seasons: null });
  assert.equal(formatProgress(t), 'S1 E3');
});

test('formatProgress series yang belum mulai', () => {
  const t = makeTitle({ type: 'series', current_season: null, current_episode: null });
  assert.equal(formatProgress(t), 'Belum mulai');
});

test('formatProgress film kosong', () => {
  assert.equal(formatProgress(makeTitle({ type: 'film' })), '');
});

test('isContinueWatching hanya untuk status sedang_ditonton', () => {
  assert.equal(isContinueWatching(makeTitle({ status: 'sedang_ditonton' })), true);
  for (const status of ['mau_ditonton', 'selesai', 'dihentikan']) {
    assert.equal(isContinueWatching(makeTitle({ status })), false);
  }
});
