import type { Usuario } from './interfaces/usuario';
import type { EmpresaSesion } from './interfaces/empresa-sesion';
import type { PerfilRemoto } from './interfaces/perfil-remoto';
import type { PermisosPorRol } from './tipos/permisos-por-rol';
import type { TokenEmpresa } from './interfaces/token-empresa';
/**
 * Permisos efectivos: los que envía la API; si solo envía roles, se traducen con la tabla de la configuración.
 * Agregar un rol es cambiar la configuración, no el código.
 */
export function resolverPermisos(perfil: PerfilRemoto, permisosPorRol: PermisosPorRol = {}): string[] {
  const permisos = perfil.permisos.length ? perfil.permisos : perfil.roles.flatMap((rol) => permisosPorRol[rol] ?? []);
  return [...new Set(permisos)];
}

/** Agrega una página a las empresas ya cargadas, sin repetir ninguna. */
export function unirEmpresas(cargadas: readonly EmpresaSesion[], nuevas: readonly EmpresaSesion[]): EmpresaSesion[] {
  const conocidas = new Set(cargadas.map((empresa) => empresa.ruc));
  return [...cargadas, ...nuevas.filter((empresa) => !conocidas.has(empresa.ruc))];
}

/** Inicial para el avatar. */
export function obtenerInicial(usuario: Usuario): string {
  return usuario.nombre.trim().charAt(0).toUpperCase();
}

const MAXIMO_NOMBRE_USUARIO = 80;

/** El nombre llega de un micro (código de otro origen): se descarta lo que no es texto, se recorta y se limita su largo. */
export function normalizarNombreUsuario(valor: unknown): string | null {
  if (typeof valor !== 'string') {
    return null;
  }
  const nombre = valor.trim().slice(0, MAXIMO_NOMBRE_USUARIO);
  return nombre === '' ? null : nombre;
}

/** Margen para renovar antes de que el token venza de verdad: que no caduque a mitad de una petición. */
export const MARGEN_RENOVACION_MS = 60_000;

export function estaVigente(token: TokenEmpresa, ruc: string, ahora: number = Date.now()): boolean {
  return token.ruc === ruc && token.venceEn - MARGEN_RENOVACION_MS > ahora;
}
