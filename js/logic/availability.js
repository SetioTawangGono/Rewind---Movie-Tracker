const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Cache dianggap usang bila kosong, beda negara, atau lebih tua dari 24 jam.
 * @param {import('../types.js').Title} t
 * @param {Date} now
 * @param {string} country
 * @returns {boolean}
 */
export function isAvailabilityStale(t, now, country) {
  if (!t.availability || t.availability.country !== country) return true;
  if (!t.availability_updated_at) return true;
  const updated = new Date(t.availability_updated_at).getTime();
  if (Number.isNaN(updated)) return true;
  return now.getTime() - updated > DAY_MS;
}
