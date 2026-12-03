import { applyStatusChange } from './status.js';

/**
 * Label progres menonton. Film tidak punya progres.
 * @param {import('../types.js').Title} t
 * @returns {string}
 */
export function formatProgress(t) {
  if (t.type !== 'series') return '';
  if (t.current_season == null && t.current_episode == null) return 'Belum mulai';
  const base = `S${t.current_season ?? '?'} E${t.current_episode ?? '?'}`;
  return t.total_seasons == null ? base : `${base} dari ${t.total_seasons} season`;
}

/**
 * @param {import('../types.js').Title} t
 * @returns {boolean}
 */
export function isContinueWatching(t) {
  return t.status === 'sedang_ditonton';
}

export { applyStatusChange };
