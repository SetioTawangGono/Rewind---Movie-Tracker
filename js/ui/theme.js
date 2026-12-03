const KEY = 'rewind-theme';

function stored() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

export function initTheme() {
  const t = stored();
  if (t === 'light' || t === 'dark') {
    document.documentElement.dataset.theme = t;
  } else {
    document.documentElement.dataset.theme = 'dark';
  }
}

export function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(KEY, next); } catch { /* storage diblokir: abaikan */ }
  return next;
}
