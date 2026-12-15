import type { Usuario } from './interfaces/usuario';
import type { PerfilRemoto } from './interfaces/perfil-remoto';
import type { PermisosPorRol } from './tipos/permisos-por-rol';
/**
 * Permisos efectivos: los que envía la API; si solo envía roles, se traducen con la tabla de la configuración.
 * Agregar un rol es cambiar la configuración, no el código.
 */
export function resolverPermisos(perfil: PerfilRemoto, permisosPorRol: PermisosPorRol = {}): string[] {
  const permisos = perfil.permisos.length ? perfil.permisos : perfil.roles.flatMap((rol) => permisosPorRol[rol] ?? []);
  return [...new Set(permisos)];
}

/** Inicial para el avatar. */
export function obtenerInicial(usuario: Usuario): string {
  return usuario.nombre.trim().charAt(0).toUpperCase();
}
