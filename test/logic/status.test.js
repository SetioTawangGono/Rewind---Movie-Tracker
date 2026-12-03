import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTitle } from '../helpers.js';
import { applyStatusChange } from '../../js/logic/status.js';
import { applyStatusChange as applyFromProgress } from '../../js/logic/progress.js';

test('applyStatusChange mengisi finished_on saat selesai dan masih kosong', () => {
  const t = makeTitle({ finished_on: null });
  assert.deepEqual(applyStatusChange(t, 'selesai', '2026-12-03'), {
    status: 'selesai',
    finished_on: '2026-12-03',
  });
});

test('applyStatusChange tidak menimpa finished_on yang sudah ada', () => {
  const t = makeTitle({ finished_on: '2026-01-01' });
  assert.deepEqual(applyStatusChange(t, 'selesai', '2026-12-03'), { status: 'selesai' });
});

test('applyStatusChange tidak mengisi finished_on untuk status lain', () => {
  const t = makeTitle({ finished_on: null });
  assert.deepEqual(applyStatusChange(t, 'sedang_ditonton', '2026-12-03'), { status: 'sedang_ditonton' });
});

test('applyStatusChange juga tersedia lewat progress.js', () => {
  assert.equal(applyFromProgress, applyStatusChange);
});
