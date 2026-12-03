/**
 * @param {Pick<import('../types.js').Title, 'poster_url'>} t
 * @returns {string}
 */
export function posterSrc({ poster_url }) {
  return (poster_url && poster_url.trim()) || 'img/no-poster.svg';
}
