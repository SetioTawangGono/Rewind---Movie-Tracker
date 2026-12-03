const KINDS = ['subscription', 'rent', 'buy', 'free'];
const BASE = 'https://streaming-availability.p.rapidapi.com';
const HOST = 'streaming-availability.p.rapidapi.com';

/**
 * @param {any} raw
 * @param {string} country
 * @returns {import('../../../js/types.js').Availability}
 */
export function mapAvailability(raw, country) {
  const options = raw?.streamingOptions?.[country];
  const seen = new Set();
  const platforms = [];

  for (const opt of Array.isArray(options) ? options : []) {
    const name = opt?.service?.name ?? '';
    const kind = opt?.type;
    if (!name || !KINDS.includes(kind)) continue;

    const key = `${name}\u0000${kind}`;
    if (seen.has(key)) continue;
    seen.add(key);

    platforms.push({ name, kind, link: opt.link ?? null });
  }

  return { country, platforms };
}

/**
 * @param {{tmdb_id?: number, type?: string, country?: string}} body
 * @param {typeof fetch} fetchFn
 * @param {string} key
 * @returns {Promise<{status: number, json: object}>}
 */
export async function handleAvailabilityRequest(body, fetchFn, key) {
  const tmdbId = body?.tmdb_id;
  const type = body?.type;
  const country = body?.country;

  if (
    !Number.isFinite(tmdbId) ||
    (type !== 'film' && type !== 'series') ||
    typeof country !== 'string' ||
    country.length !== 2
  ) {
    return { status: 400, json: { error: 'bad_request' } };
  }

  const path = type === 'film' ? 'movie' : 'tv';
  const url = `${BASE}/shows/${path}/${tmdbId}?country=${encodeURIComponent(country)}`;

  let res;
  try {
    res = await fetchFn(url, {
      headers: {
        'X-RapidAPI-Key': key,
        'X-RapidAPI-Host': HOST,
      },
    });
  } catch {
    return { status: 502, json: { error: 'upstream' } };
  }

  if (res.status === 429) return { status: 429, json: { error: 'rate_limited' } };
  if (res.status >= 400) return { status: 502, json: { error: 'upstream' } };

  try {
    const data = await res.json();
    return { status: 200, json: { availability: mapAvailability(data, country) } };
  } catch {
    return { status: 502, json: { error: 'upstream' } };
  }
}
