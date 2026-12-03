/**
 * Patch status, mengisi `finished_on` sekali saat berubah menjadi selesai.
 * @param {import('../types.js').Title} t
 * @param {import('../types.js').Status} next
 * @param {string} today tanggal ISO `YYYY-MM-DD`
 * @returns {Partial<import('../types.js').NewTitle>}
 */
export function applyStatusChange(t, next, today) {
  const patch = { status: next };
  if (next === 'selesai' && !t.finished_on) patch.finished_on = today;
  return patch;
}
