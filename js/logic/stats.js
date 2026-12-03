/**
 * @param {import('../types.js').Title[]} ts
 * @returns {{byStatus: Record<import('../types.js').Status, number>, films: number, series: number, averageRating: number|null}}
 */
export function summarize(ts) {
  const byStatus = { mau_ditonton: 0, sedang_ditonton: 0, selesai: 0, dihentikan: 0 };
  let films = 0;
  let series = 0;
  let sum = 0;
  let rated = 0;

  for (const t of ts) {
    if (t.status in byStatus) byStatus[t.status] += 1;
    if (t.type === 'film') films += 1;
    if (t.type === 'series') series += 1;
    if (typeof t.rating === 'number' && !Number.isNaN(t.rating)) {
      sum += t.rating;
      rated += 1;
    }
  }

  return { byStatus, films, series, averageRating: rated ? sum / rated : null };
}
