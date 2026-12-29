// Menú del shell: el árbol de opciones que entrega la API (de cualquier profundidad) o lo que publica cada micro (menu.json).
import { puede } from '@facturacion-frontend/comun';
import type { AccesoRapido } from './interfaces/acceso-rapido';
import type { ItemCrudo } from './interfaces/item-crudo';
import type { OpcionMenu } from './interfaces/opcion-menu';
import type { UbicacionEnMenu } from './interfaces/ubicacion-en-menu';

const RUTA_VALIDA = /^[\w-]+(\/[\w-]+)*$/;
const CODIGO_VALIDO = /^[\w.-]+$/;
const MAXIMO_OPCIONES = 30;
const MAXIMO_NIVELES = 6;
const MAXIMO_ETIQUETA = 40;
const MAXIMO_ICONO = 40;

/** El menu.json viene de otro origen: se descarta lo mal formado y se recortan los textos. */
export function leerItemsMenu(crudo: unknown): OpcionMenu[] {
  if (!Array.isArray(crudo)) {
    return [];
  }
  return crudo
    .filter(esItemCrudo)
    .slice(0, MAXIMO_OPCIONES)
    .map((i) => ({
      codigo: i.path.replaceAll('/', '-'),
      etiqueta: i.label.slice(0, MAXIMO_ETIQUETA),
      ruta: i.path,
      permiso: typeof i.permission === 'string' ? i.permission : undefined,
      opciones: [],
    }));
}

/** Las opciones de la respuesta de `GET /usuarios/me/menu` (`opciones` anidadas, ya filtradas por lo que el usuario puede ver). */
export function leerOpcionesDeApi(crudo: unknown): OpcionMenu[] {
  const opciones = typeof crudo === 'object' && crudo !== null ? (crudo as Record<string, unknown>)['opciones'] : undefined;
  return leerNivel(opciones, 1);
}

function leerNivel(crudo: unknown, nivel: number): OpcionMenu[] {
  if (!Array.isArray(crudo) || nivel > MAXIMO_NIVELES) {
    return [];
  }
  return crudo
    .filter(esOpcionCruda)
    .slice(0, MAXIMO_OPCIONES)
    .map((o) => ({
      codigo: o['codigo'] as string,
      etiqueta: (o['etiqueta'] as string).slice(0, MAXIMO_ETIQUETA),
      icono: typeof o['icono'] === 'string' && o['icono'] !== '' ? o['icono'].slice(0, MAXIMO_ICONO) : undefined,
      modulo: typeof o['modulo'] === 'string' && CODIGO_VALIDO.test(o['modulo']) ? o['modulo'] : undefined,
      ruta: typeof o['ruta'] === 'string' && RUTA_VALIDA.test(o['ruta']) ? o['ruta'] : undefined,
      permiso: typeof o['permiso'] === 'string' ? o['permiso'] : undefined,
      opciones: leerNivel(o['opciones'], nivel + 1),
    }));
}

function esOpcionCruda(valor: unknown): valor is Record<string, unknown> {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }
  const opcion = valor as Record<string, unknown>;
  return typeof opcion['etiqueta'] === 'string' && typeof opcion['codigo'] === 'string' && CODIGO_VALIDO.test(opcion['codigo']);
}

function esItemCrudo(valor: unknown): valor is ItemCrudo {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }
  const item = valor as Record<string, unknown>;
  return typeof item['label'] === 'string' && typeof item['path'] === 'string' && RUTA_VALIDA.test(item['path']);
}

export function filtrarPorPermisos(opciones: readonly OpcionMenu[], permisos: readonly string[]): OpcionMenu[] {
  return opciones.filter((o) => puede(permisos, o.permiso));
}

export function esPantalla(opcion: OpcionMenu): boolean {
  return opcion.ruta !== undefined;
}

/** Ruta de una pantalla: `/modulo/pantalla`; sin módulo propio, el de su carpeta de primer nivel (`raiz`). */
export function obtenerRutaPantalla(raiz: OpcionMenu, pantalla: OpcionMenu): string {
  return `/${pantalla.modulo ?? raiz.codigo}/${pantalla.ruta}`;
}

/** Todas las pantallas de las opciones dadas, con las carpetas que las contienen, en el orden del menú. */
export function listarUbicaciones(opciones: readonly OpcionMenu[]): UbicacionEnMenu[] {
  const resultado: UbicacionEnMenu[] = [];
  const visitar = (opcion: OpcionMenu, superiores: OpcionMenu[]): void => {
    if (esPantalla(opcion)) {
      resultado.push({ carpetas: superiores, pantalla: opcion });
      return;
    }
    const carpetas = [...superiores, opcion];
    opcion.opciones.forEach((hija) => visitar(hija, carpetas));
  };
  opciones.forEach((opcion) => visitar(opcion, []));
  return resultado;
}

/** Módulo al que pertenece una pantalla: el suyo y, sin él, el de su carpeta de primer nivel. */
export function obtenerModuloDeUbicacion(ubicacion: UbicacionEnMenu): string {
  return ubicacion.pantalla.modulo ?? ubicacion.carpetas[0].codigo;
}

/** Ruta de la primera pantalla de una opción (en cualquier nivel), o `/codigo` si no tiene pantallas. */
export function obtenerRutaInicial(opcion: OpcionMenu): string {
  const primera = listarUbicaciones([opcion])[0];
  return primera ? obtenerRutaPantalla(opcion, primera.pantalla) : `/${opcion.codigo}`;
}

export function contarPantallas(opcion: OpcionMenu): number {
  return listarUbicaciones([opcion]).length;
}

/** Las primeras pantallas de una opción, para abrirlas sin pasar por el menú. */
export function listarAccesosRapidos(opcion: OpcionMenu, maximo: number): AccesoRapido[] {
  return listarUbicaciones([opcion])
    .slice(0, maximo)
    .map(({ pantalla }) => ({ codigo: pantalla.codigo, etiqueta: pantalla.etiqueta, ruta: obtenerRutaPantalla(opcion, pantalla) }));
}

/** `true` si la opción (o algo de lo que contiene) tiene alguna pantalla de ese módulo. */
export function tieneModulo(opcion: OpcionMenu, modulo: string): boolean {
  return listarUbicaciones([opcion]).some((u) => obtenerModuloDeUbicacion(u) === modulo);
}

/** Dónde está la pantalla `/modulo/ruta` en el menú; sin la ruta exacta, la primera pantalla de ese módulo. */
export function buscarUbicacion(menu: readonly OpcionMenu[], modulo: string, ruta: string): UbicacionEnMenu | undefined {
  const delModulo = listarUbicaciones(menu).filter((u) => obtenerModuloDeUbicacion(u) === modulo);
  return delModulo.find((u) => u.pantalla.ruta === ruta) ?? delModulo[0];
}

/** El menú sin las pantallas cuyo módulo no cumple `conservar`, y sin las carpetas que quedan vacías. */
export function podarMenu(menu: readonly OpcionMenu[], conservar: (modulo: string) => boolean): OpcionMenu[] {
  const podar = (opcion: OpcionMenu, raiz: OpcionMenu): OpcionMenu | undefined => {
    if (esPantalla(opcion)) {
      return conservar(opcion.modulo ?? raiz.codigo) ? opcion : undefined;
    }
    const opciones = opcion.opciones.map((hija) => podar(hija, raiz)).filter((hija) => hija !== undefined);
    return opciones.length > 0 ? { ...opcion, opciones } : undefined;
  };
  return menu.map((opcion) => podar(opcion, opcion)).filter((opcion) => opcion !== undefined);
}
