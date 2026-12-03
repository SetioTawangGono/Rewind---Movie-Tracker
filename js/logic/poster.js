/**
 * @param {Pick<import('../types.js').Title, 'poster_url'>} t
 * @returns {string}
 */
export function posterSrc({ poster_url }) {
  return poster_url || 'img/no-poster.svg';
}
