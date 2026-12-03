import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTitle } from '../helpers.js';
import { isAvailabilityStale } from '../../js/logic/availability.js';

const NOW = new Date('2026-12-03T12:00:00.000Z');
const hoursAgo = (h) => new Date(NOW.getTime() - h * 60 * 60 * 1000).toISOString();

test('isAvailabilityStale true bila cache belum ada', () => {
  assert.equal(isAvailabilityStale(makeTitle({ availability: null }), NOW, 'ID'), true);
});

test('isAvailabilityStale true bila cache lebih dari 24 jam', () => {
  const t = makeTitle({
    availability: { country: 'ID', platforms: [] },
    availability_updated_at: hoursAgo(25),
  });
  assert.equal(isAvailabilityStale(t, NOW, 'ID'), true);
});

test('isAvailabilityStale false bila cache 23 jam dan negara sama', () => {
  const t = makeTitle({
    availability: { country: 'ID', platforms: [] },
    availability_updated_at: hoursAgo(23),
  });
  assert.equal(isAvailabilityStale(t, NOW, 'ID'), false);
});

test('isAvailabilityStale true bila negara cache berbeda', () => {
  const t = makeTitle({
    availability: { country: 'US', platforms: [] },
    availability_updated_at: hoursAgo(1),
  });
  assert.equal(isAvailabilityStale(t, NOW, 'ID'), true);
});

test('isAvailabilityStale true bila waktu cache tidak diketahui', () => {
  const t = makeTitle({ availability: { country: 'ID', platforms: [] }, availability_updated_at: null });
  assert.equal(isAvailabilityStale(t, NOW, 'ID'), true);
});

test('isAvailabilityStale true bila tanggal cache rusak', () => {
  const t = makeTitle({ availability: { country: 'ID', platforms: [] }, availability_updated_at: 'bukan-tanggal' });
  assert.equal(isAvailabilityStale(t, NOW, 'ID'), true);
});
