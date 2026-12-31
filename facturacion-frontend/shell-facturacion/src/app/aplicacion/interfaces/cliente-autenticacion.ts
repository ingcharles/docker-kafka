import type { AltaSegundoFactor } from '../../dominio/sesion/interfaces/alta-segundo-factor';
import type { DesafioAcceso } from '../../dominio/sesion/interfaces/desafio-acceso';
import type { PaginaEmpresas } from '../../dominio/sesion/interfaces/pagina-empresas';
import type { PerfilRemoto } from '../../dominio/sesion/interfaces/perfil-remoto';
import type { SesionSegundoFactor } from '../../dominio/sesion/interfaces/sesion-segundo-factor';

export interface ClienteAutenticacion {
  /** Devuelve el token emitido por la API o, si la cuenta usa segundo factor, el desafío para completarlo. */
  iniciarSesion(usuario: string, clave: string): Promise<string | DesafioAcceso>;
  prepararSegundoFactor(desafio: string): Promise<AltaSegundoFactor>;
  verificarSegundoFactor(desafio: string, codigo: string): Promise<SesionSegundoFactor>;
  /** El perfil con la primera página de empresas. */
  obtenerPerfil(token: string): Promise<PerfilRemoto>;
  /** La página `pagina` (desde 0) de las empresas del usuario. */
  listarEmpresas(token: string, pagina: number): Promise<PaginaEmpresas>;
}
