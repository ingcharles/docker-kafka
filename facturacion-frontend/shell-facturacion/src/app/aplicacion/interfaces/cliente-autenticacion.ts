import type { PerfilRemoto } from '../../dominio/sesion/interfaces/perfil-remoto';

export interface ClienteAutenticacion {
  /** Devuelve el token emitido por la API. */
  iniciarSesion(usuario: string, clave: string): Promise<string>;
  obtenerPerfil(token: string): Promise<PerfilRemoto>;
}
