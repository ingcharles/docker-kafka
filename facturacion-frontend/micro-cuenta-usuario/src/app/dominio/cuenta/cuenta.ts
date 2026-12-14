// Modelos y reglas puras de la cuenta del usuario (sin Angular ni HTTP).

/** Empresa a la que pertenece el usuario, con su rol y alcance. */
export interface EmpresaRol {
  ruc: string;
  rol: string;
  establecimiento?: string | null;
  puntoEmision?: string | null;
  razonSocial?: string | null;
}

export interface ApiKey {
  id: string;
  nombre: string;
  ruc: string;
  rol: string;
  establecimiento?: string | null;
  puntoEmision?: string | null;
  fechaCreacion: string;
  fechaExpiracion: string;
  revocada: boolean;
}

/** Filtros del listado de api-keys (los vacíos no se envían a la API). */
export interface FiltroApiKeys {
  q?: string;
  ruc?: string;
  revocada?: boolean;
}

/** Datos para crear una api-key; `establecimiento` y `puntoEmision` la acotan (vacíos = toda la empresa). */
export interface NuevaApiKey {
  nombre: string;
  ruc: string;
  expiracionEnDias: number;
  establecimiento?: string;
  puntoEmision?: string;
}

/** La API devuelve el valor una sola vez, al crearla. */
export interface ApiKeyCreada extends Omit<ApiKey, 'revocada'> {
  valor: string;
}

export interface Perfil {
  email: string;
  nombres: string;
  apellidos: string;
}

export interface PerfilEditable {
  nombres: string;
  apellidos: string;
}

export interface CambioContrasena {
  passwordActual: string;
  passwordNueva: string;
}

export const TEXTO_TODA_LA_EMPRESA = 'Toda la empresa';
export const TEXTO_VIGENTE = 'Vigente';
export const TEXTO_REVOCADA = 'Revocada';
export const TEXTO_VENCIDA = 'Vencida';

/** El alcance de un acceso: toda la empresa, un establecimiento o un punto de emisión (`001-002`). */
export function describirAlcance(establecimiento?: string | null, puntoEmision?: string | null): string {
  if (establecimiento && puntoEmision) {
    return `${establecimiento}-${puntoEmision}`;
  }
  return establecimiento ? `Establecimiento ${establecimiento}` : TEXTO_TODA_LA_EMPRESA;
}

/** Revocada y vencida se distinguen para que quien la ve sepa si hay algo que hacer. */
export function describirEstado(apiKey: Pick<ApiKey, 'revocada' | 'fechaExpiracion'>, ahora: number = Date.now()): string {
  if (apiKey.revocada) {
    return TEXTO_REVOCADA;
  }
  return Date.parse(apiKey.fechaExpiracion) <= ahora ? TEXTO_VENCIDA : TEXTO_VIGENTE;
}
