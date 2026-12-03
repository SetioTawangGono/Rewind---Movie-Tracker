import { initTheme, toggleTheme } from './theme.js';
import { escapeHtml } from '../logic/escape.js';

const NAV = [
  ['dashboard', 'Dashboard', 'dashboard.html'],
  ['koleksi', 'Koleksi', 'koleksi.html'],
  ['tambah', 'Tambah judul', 'tambah.html'],
  ['pengaturan', 'Pengaturan', 'pengaturan.html'],
];

const LOGO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12a8 8 0 1 1 2.3 5.6"/><path d="M4 18v-6h6"/></svg>`;

export function renderShell(active) {
  initTheme();
  const dark = document.documentElement.dataset.theme !== 'light';

  const root = document.getElementById('app');
  root.className = 'app';
  root.innerHTML = `
    <aside class="sidebar">
      <div class="sidebar__brand">${LOGO}<span>Rewind</span></div>
      <nav class="sidebar__nav">
        ${NAV.map(([key, label, href]) =>
          `<a class="nav-link" href="${href}"${key === active ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a>`
        ).join('')}
      </nav>
      <div class="sidebar__foot">
        <div class="sidebar__row">
          <span id="theme-label">${dark ? 'Tema gelap' : 'Tema terang'}</span>
          <button class="switch" id="theme-toggle" type="button" aria-pressed="${dark}" aria-label="Ganti tema"></button>
        </div>
        <button class="sidebar__logout" id="logout" type="button">Keluar</button>
      </div>
    </aside>
    <main class="app__main"></main>
  `;

  const btn = root.querySelector('#theme-toggle');
  const label = root.querySelector('#theme-label');
  btn.addEventListener('click', () => {
    const next = toggleTheme();
    btn.setAttribute('aria-pressed', String(next === 'dark'));
    label.textContent = next === 'dark' ? 'Tema gelap' : 'Tema terang';
  });

  return root.querySelector('main');
}
