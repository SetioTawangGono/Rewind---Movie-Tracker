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
    <header class="topbar">
      <button class="menu-btn" id="menu-toggle" type="button" aria-expanded="false" aria-controls="sidebar" aria-label="Menu">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      </button>
      <div class="topbar__brand">${LOGO}<span>Rewind</span></div>
    </header>
    <aside class="sidebar" id="sidebar">
      <div class="sidebar__brand">${LOGO}<span>Rewind</span>
        <button class="sidebar__close" id="nav-close" type="button" aria-label="Tutup menu">✕</button>
      </div>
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
    <div class="backdrop" id="backdrop"></div>
    <main class="app__main"></main>
  `;

  const menu = root.querySelector('#menu-toggle');
  const setNav = (open) => {
    root.classList.toggle('nav-open', open);
    menu.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menu.addEventListener('click', () => setNav(!root.classList.contains('nav-open')));
  root.querySelector('#nav-close').addEventListener('click', () => setNav(false));
  root.querySelector('#backdrop').addEventListener('click', () => setNav(false));
  root.querySelector('.sidebar__nav').addEventListener('click', (e) => {
    if (e.target.closest('a')) setNav(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setNav(false);
  });

  const btn = root.querySelector('#theme-toggle');
  const label = root.querySelector('#theme-label');
  btn.addEventListener('click', () => {
    const next = toggleTheme();
    btn.setAttribute('aria-pressed', String(next === 'dark'));
    label.textContent = next === 'dark' ? 'Tema gelap' : 'Tema terang';
  });

  return root.querySelector('main');
}
