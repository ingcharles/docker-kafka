import type { TokenEmpresa } from '../../dominio/sesion/interfaces/token-empresa';

/** Pide a la API el token con el que se opera una empresa (con el rol que el usuario tiene en ella). */
export interface FuenteTokenEmpresa {
  obtener(ruc: string, tokenSesion: string): Promise<TokenEmpresa>;
}
