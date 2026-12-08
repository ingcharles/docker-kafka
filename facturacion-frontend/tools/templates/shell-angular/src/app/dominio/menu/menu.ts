// Menú del shell: módulos permitidos + submenú que publica cada micro (menu.json).
import { puede } from '@__PROJECT__/comun';

export interface ItemMenu {
  etiqueta: string;
  ruta: string;
  permiso?: string;
}

export interface GrupoMenu {
  nombre: string;
  etiqueta: string;
  items: ItemMenu[];
}

/** Forma de cada ítem en el menu.json del micro (contrato público, en inglés). */
interface ItemCrudo {
  label: string;
  path: string;
  permission?: unknown;
}

const RUTA_VALIDA = /^[\w-]+(\/[\w-]+)*$/;
const MAXIMO_ITEMS = 30;
const MAXIMO_ETIQUETA = 40;

/** El menu.json viene de otro origen: se descarta lo mal formado y se recortan los textos. */
export function leerItemsMenu(crudo: unknown): ItemMenu[] {
  if (!Array.isArray(crudo)) {
    return [];
  }
  return crudo
    .filter(esItemCrudo)
    .slice(0, MAXIMO_ITEMS)
    .map((i) => ({
      etiqueta: i.label.slice(0, MAXIMO_ETIQUETA),
      ruta: i.path,
      permiso: typeof i.permission === 'string' ? i.permission : undefined,
    }));
}

export function filtrarPorPermisos(items: readonly ItemMenu[], permisos: readonly string[]): ItemMenu[] {
  return items.filter((i) => puede(permisos, i.permiso));
}

/** Ruta de la primera pantalla de un grupo: `/modulo/pantalla` o `/modulo`. */
export function obtenerRutaInicial(grupo: GrupoMenu): string {
  const primera = grupo.items[0];
  return primera ? `/${grupo.nombre}/${primera.ruta}` : `/${grupo.nombre}`;
}

function esItemCrudo(valor: unknown): valor is ItemCrudo {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }
  const item = valor as Record<string, unknown>;
  return typeof item['label'] === 'string' && typeof item['path'] === 'string' && RUTA_VALIDA.test(item['path']);
}
