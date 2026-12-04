// Tema claro/oscuro: respeta el sistema y recuerda la elección del usuario.
export type Theme = 'light' | 'dark';
const KEY = 'mfe-theme';

function saved(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

export function currentTheme(): Theme {
  return saved() ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

export function applyTheme(theme: Theme, persist = true): void {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.style.colorScheme = theme;
  if (persist) {
    try { localStorage.setItem(KEY, theme); } catch { /* modo privado */ }
  }
  // Los micros pueden escuchar este evento si necesitan reaccionar al tema.
  window.dispatchEvent(new CustomEvent('mfe:theme', { detail: theme }));
}

export function initTheme(): void {
  applyTheme(currentTheme(), false);
}

export function toggleTheme(): Theme {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  return next;
}
