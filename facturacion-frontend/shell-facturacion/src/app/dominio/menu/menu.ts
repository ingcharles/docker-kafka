// Menú del shell: módulos permitidos + submenú que publica cada micro (menu.json).
import { puede } from '@facturacion-frontend/comun';

export interface ItemMenu {
  etiqueta: string;
  ruta: string;
  permiso?: string;
  /** Nombre del icono (catálogo de la librería ui); lo define la base de datos. */
  icono?: string;
}

/** Lo que entrega la fuente del menú: los grupos y, si la API los calcula, los permisos efectivos de la persona. */
export interface ResultadoMenu {
  grupos: GrupoMenu[];
  permisos?: string[];
}

export interface GrupoMenu {
  nombre: string;
  etiqueta: string;
  icono?: string;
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

const MAXIMO_MODULOS = 30;
const MAXIMO_ICONO = 40;
const CODIGO_MODULO_VALIDO = /^[\w-]+$/;

/** Grupos del menú a partir de la respuesta de `GET /usuarios/me/menu` (módulos con sus opciones, ya filtrados). */
export function leerModulosDeApi(crudo: unknown): GrupoMenu[] {
  const modulos = typeof crudo === 'object' && crudo !== null ? (crudo as Record<string, unknown>)['modulos'] : undefined;
  if (!Array.isArray(modulos)) {
    return [];
  }
  return modulos
    .filter(esModuloCrudo)
    .slice(0, MAXIMO_MODULOS)
    .map((m) => ({
      nombre: m['codigo'],
      etiqueta: m['etiqueta'].slice(0, MAXIMO_ETIQUETA),
      icono: leerIcono(m['icono']),
      items: leerOpcionesDeApi(m['opciones']),
    }));
}

function leerOpcionesDeApi(crudo: unknown): ItemMenu[] {
  if (!Array.isArray(crudo)) {
    return [];
  }
  return crudo
    .filter((o): o is Record<string, string> => typeof o === 'object' && o !== null && typeof (o as Record<string, unknown>)['etiqueta'] === 'string' && typeof (o as Record<string, unknown>)['ruta'] === 'string' && RUTA_VALIDA.test((o as Record<string, string>)['ruta']))
    .slice(0, MAXIMO_ITEMS)
    .map((o) => ({
      etiqueta: o['etiqueta'].slice(0, MAXIMO_ETIQUETA),
      ruta: o['ruta'],
      permiso: typeof o['permiso'] === 'string' ? o['permiso'] : undefined,
      icono: leerIcono(o['icono']),
    }));
}

function leerIcono(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor !== '' ? valor.slice(0, MAXIMO_ICONO) : undefined;
}

function esModuloCrudo(valor: unknown): valor is Record<string, string> {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }
  const modulo = valor as Record<string, unknown>;
  return typeof modulo['etiqueta'] === 'string' && typeof modulo['codigo'] === 'string' && CODIGO_MODULO_VALIDO.test(modulo['codigo']);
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
