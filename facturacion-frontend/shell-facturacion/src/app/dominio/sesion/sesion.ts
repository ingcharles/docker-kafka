// Sesión del usuario en el shell. Solo datos y reglas puras: sin Angular ni HTTP.
export interface Usuario {
  nombre: string;
  correo?: string;
}

/** Empresa a la que pertenece el usuario y su rol allí. */
export interface EmpresaSesion {
  ruc: string;
  rol: string;
  /** Razón social para mostrarla junto al RUC; falta si la API aún no la conoce. */
  razonSocial?: string;
}

export interface Sesion {
  token: string;
  usuario: Usuario;
  permisos: string[];
  empresas?: EmpresaSesion[];
}

/** Perfil que devuelve la API, ya traducido a nombres propios por el adaptador HTTP. */
export interface PerfilRemoto {
  usuario: Usuario;
  permisos: string[];
  roles: string[];
  empresas?: EmpresaSesion[];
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

const MAXIMO_NOMBRE_USUARIO = 80;

/** El nombre llega de un micro (código de otro origen): se descarta lo que no es texto, se recorta y se limita su largo. */
export function normalizarNombreUsuario(valor: unknown): string | null {
  if (typeof valor !== 'string') {
    return null;
  }
  const nombre = valor.trim().slice(0, MAXIMO_NOMBRE_USUARIO);
  return nombre === '' ? null : nombre;
}

/** Token para operar una empresa (lo emite la API, vale poco tiempo y no se guarda: vive en memoria del shell). */
export interface TokenEmpresa {
  ruc: string;
  token: string;
  /** Instante de vencimiento en milisegundos desde 1970. */
  venceEn: number;
}

/** Margen para renovar antes de que el token venza de verdad: que no caduque a mitad de una petición. */
export const MARGEN_RENOVACION_MS = 60_000;

export function estaVigente(token: TokenEmpresa, ruc: string, ahora: number = Date.now()): boolean {
  return token.ruc === ruc && token.venceEn - MARGEN_RENOVACION_MS > ahora;
}
