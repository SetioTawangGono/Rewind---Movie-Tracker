/**
 * @typedef {import('./types.js').TitleType} TitleType
 *
 * @typedef {Object} SearchResult
 * @property {number} tmdb_id
 * @property {TitleType} type
 * @property {string} title
 * @property {number|null} year
 * @property {string|null} poster_url
 * @property {string|null} overview
 *
 * @typedef {SearchResult & {
 *   genres: string[],
 *   total_seasons: number|null,
 *   total_episodes: number|null,
 * }} Metadata
 */

const MESSAGES = {
  duplicate: 'Sudah ada di koleksimu',
  rate_limited: 'Kuota pencarian habis untuk sekarang. Kamu tetap bisa mengisi manual.',
  upstream: 'Pencarian sedang bermasalah. Kamu tetap bisa mengisi manual.',
  unknown: 'Terjadi kesalahan. Coba lagi.',
};

/**
 * @param {(name: string, body: object) => Promise<{data?: any, error?: any}>} invoke
 * @param {string} query
 * @returns {Promise<{results: SearchResult[], error: null|'rate_limited'|'upstream'|'unauthorized'}>}
 */
export async function runSearch(invoke, query) {
  const q = typeof query === 'string' ? query.trim() : '';
  if (!q) return { results: [], error: null };

  const { data, error } = await invoke('search-titles', { mode: 'search', query: q });
  if (error) {
    const status = error.context?.status;
    if (status === 401) return { results: [], error: 'unauthorized' };
    return { results: [], error: status === 429 ? 'rate_limited' : 'upstream' };
  }
  return { results: data?.results ?? [], error: null };
}

/**
 * @param {(name: string, body: object) => Promise<{data?: any, error?: any}>} invoke
 * @param {number} tmdb_id
 * @param {TitleType} type
 * @returns {Promise<Metadata|null>}
 */
export async function fetchMetadata(invoke, tmdb_id, type) {
  const { data, error } = await invoke('search-titles', { mode: 'details', tmdb_id, type });
  if (error) return null;
  return data?.metadata ?? null;
}

/**
 * @param {'duplicate'|'rate_limited'|'upstream'|'unknown'} code
 * @returns {string}
 */
export function errorMessage(code) {
  return MESSAGES[code] ?? MESSAGES.unknown;
}
