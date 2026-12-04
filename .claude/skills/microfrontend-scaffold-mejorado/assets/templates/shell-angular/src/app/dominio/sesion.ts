// Sesión del usuario en el shell. Solo datos y reglas puras: sin Angular ni HTTP.
export interface Usuario {
  nombre: string;
  correo?: string;
}

export interface Sesion {
  token: string;
  usuario: Usuario;
  permisos: string[];
}

/** Perfil que devuelve la API, ya traducido a nombres propios por el adaptador HTTP. */
export interface PerfilRemoto {
  usuario: Usuario;
  permisos: string[];
  roles: string[];
}

export type PermisosPorRol = Readonly<Record<string, readonly string[]>>;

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
