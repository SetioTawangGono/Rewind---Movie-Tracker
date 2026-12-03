import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTitle } from './helpers.js';
import { ensureAvailability } from '../js/availability.js';

const NOW = new Date('2026-12-03T12:00:00.000Z');
const hoursAgo = (h) => new Date(NOW.getTime() - h * 60 * 60 * 1000).toISOString();

const CACHE = { country: 'ID', platforms: [{ name: 'Netflix', kind: 'subscription', link: null }] };
const NEW = { country: 'ID', platforms: [{ name: 'Prime Video', kind: 'rent', link: null }] };

function fakeInvoke(response = { data: { availability: NEW } }) {
  let calls = 0;
  const invoke = async () => {
    calls += 1;
    return response;
  };
  return { invoke, calls: () => calls };
}

function fakeSave() {
  const calls = [];
  const save = async (id, patch) => {
    calls.push({ id, patch });
  };
  return { save, calls };
}

test('cache segar: tidak memanggil invoke dan mengembalikan cache', async () => {
  const t = makeTitle({ availability: CACHE, availability_updated_at: hoursAgo(1) });
  const { invoke, calls } = fakeInvoke();
  const { save, calls: saves } = fakeSave();

  const result = await ensureAvailability(t, 'ID', invoke, NOW, save);

  assert.deepEqual(result, CACHE);
  assert.equal(calls(), 0);
  assert.equal(saves.length, 0);
});

test('cache 25 jam: memanggil sekali, mengembalikan hasil baru, dan menyimpan', async () => {
  const t = makeTitle({
    tmdb_id: 27205,
    availability: CACHE,
    availability_updated_at: hoursAgo(25),
  });
  const { invoke, calls } = fakeInvoke();
  const { save, calls: saves } = fakeSave();

  const result = await ensureAvailability(t, 'ID', invoke, NOW, save);

  assert.deepEqual(result, NEW);
  assert.equal(calls(), 1);
  assert.equal(saves.length, 1);
  assert.equal(saves[0].id, t.id);
  assert.deepEqual(saves[0].patch, {
    availability: NEW,
    availability_updated_at: NOW.toISOString(),
  });
});

test('negara berbeda: memanggil sekali', async () => {
  const t = makeTitle({
    tmdb_id: 27205,
    availability: { ...CACHE, country: 'US' },
    availability_updated_at: hoursAgo(1),
  });
  const { invoke, calls } = fakeInvoke();

  const result = await ensureAvailability(t, 'ID', invoke, NOW);

  assert.deepEqual(result, NEW);
  assert.equal(calls(), 1);
});

test('tmdb_id null: mengembalikan null tanpa memanggil invoke', async () => {
  const t = makeTitle({ tmdb_id: null, availability: CACHE, availability_updated_at: hoursAgo(25) });
  const { invoke, calls } = fakeInvoke();

  const result = await ensureAvailability(t, 'ID', invoke, NOW);

  assert.equal(result, null);
  assert.equal(calls(), 0);
});

test('invoke mengembalikan galat: memakai cache lama', async () => {
  const t = makeTitle({ tmdb_id: 27205, availability: CACHE, availability_updated_at: hoursAgo(25) });
  const { invoke } = fakeInvoke({ error: { message: 'upstream' } });
  const { save, calls: saves } = fakeSave();

  const result = await ensureAvailability(t, 'ID', invoke, NOW, save);

  assert.deepEqual(result, CACHE);
  assert.equal(saves.length, 0);
});

test('invoke melempar: memakai cache lama', async () => {
  const t = makeTitle({ tmdb_id: 27205, availability: CACHE, availability_updated_at: hoursAgo(25) });
  const invoke = async () => {
    throw new Error('network');
  };

  const result = await ensureAvailability(t, 'ID', invoke, NOW);

  assert.deepEqual(result, CACHE);
});
