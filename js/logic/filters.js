/**
 * Semua filter aktif digabung dengan AND; hasil terbaru dulu.
 * @param {import('../types.js').Title[]} ts
 * @param {import('../types.js').Filters} [f]
 * @returns {import('../types.js').Title[]}
 */
export function filterTitles(ts, f = {}) {
  const query = f.query ? f.query.toLowerCase() : null;

  return ts
    .filter(
      (t) =>
        (!f.type || t.type === f.type) &&
        (!f.status || t.status === f.status) &&
        (!f.genre || (t.genres ?? []).includes(f.genre)) &&
        (f.year == null || t.year === f.year) &&
        (f.minRating == null || (t.rating != null && t.rating >= f.minRating)) &&
        (!query || t.title.toLowerCase().includes(query)),
    )
    .sort((a, b) => {
      const ta = new Date(a.created_at).getTime() || 0;
      const tb = new Date(b.created_at).getTime() || 0;
      return tb - ta;
    });
}
