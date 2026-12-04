// Menú del shell = módulos permitidos (mfes.json + permisos del usuario) + submenú que publica cada micro (menu.json).
import type { Manifest } from './mfe-loader';

export interface MenuItem { label: string; path: string; permission?: string }
export interface MenuGroup { name: string; label: string; items: MenuItem[] }

// Permisos: "orders:read" exacto, "orders:*" (todo el módulo) o "*" (todo).
export function can(permissions: string[], required?: string): boolean {
  if (!required) return true;
  return permissions.some((p) => p === '*' || p === required || (p.endsWith(':*') && required.startsWith(p.slice(0, -1))));
}

const PATH = /^[\w-]+(\/[\w-]+)*$/;

function parseItems(raw: unknown): MenuItem[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Array<{ label?: unknown; path?: unknown; permission?: unknown }>)
    .filter((i) => i && typeof i.label === 'string' && typeof i.path === 'string' && PATH.test(i.path))
    .slice(0, 30)
    .map((i) => ({
      label: String(i.label).slice(0, 40),
      path: String(i.path),
      permission: typeof i.permission === 'string' ? i.permission : undefined,
    }));
}

export async function loadMenu(manifest: Manifest, permissions: string[]): Promise<MenuGroup[]> {
  const allowed = Object.entries(manifest).filter(([, e]) => can(permissions, e.permission));
  return Promise.all(
    allowed.map(async ([name, entry]) => {
      let items: MenuItem[] = [];
      if (entry.menu) {
        try {
          const r = await fetch(entry.menu, { cache: 'no-store' });
          if (r.ok) items = parseItems(((await r.json()) as { items?: unknown }).items);
        } catch { /* micro apagado: el módulo se muestra sin submenú */ }
      }
      return { name, label: entry.label, items: items.filter((i) => can(permissions, i.permission)) };
    }),
  );
}
