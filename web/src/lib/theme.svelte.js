// Tema claro/oscuro. Por defecto claro; la elección queda guardada en este dispositivo.
const KEY = 'esqueje.theme';
const META = { light: '#F6F3EC', dark: '#0F1D16' };

function saved() {
  try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
}

export const theme = $state({ mode: saved() });

export function applyTheme() {
  const root = document.documentElement;
  if (theme.mode === 'dark') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[theme.mode]);
}

export function toggleTheme() {
  theme.mode = theme.mode === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(KEY, theme.mode); } catch {}
  applyTheme();
}
