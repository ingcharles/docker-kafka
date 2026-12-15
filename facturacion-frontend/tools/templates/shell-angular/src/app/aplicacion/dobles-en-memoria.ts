// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato que las implementaciones reales.
import type { GrupoMenu } from '../dominio/menu/interfaces/grupo-menu';
import type { PerfilRemoto } from '../dominio/sesion/interfaces/perfil-remoto';
import { ErrorAutenticacion } from './puertos';
import type { AlmacenToken } from './interfaces/almacen-token';
import type { ClienteAutenticacion } from './interfaces/cliente-autenticacion';
import type { ConfiguracionShell } from './interfaces/configuracion-shell';
import type { FuenteMenu } from './interfaces/fuente-menu';

export function crearToken(payload: object): string {
  return `cabecera.${btoa(JSON.stringify(payload)).replace(/=+$/, '')}.firma`;
}

export class AlmacenTokenEnMemoria implements AlmacenToken {
  constructor(private token: string | null = null) {}
  leer(): string | null {
    return this.token;
  }
  guardar(token: string): void {
    this.token = token;
  }
  borrar(): void {
    this.token = null;
  }
}

export class ClienteAutenticacionEnMemoria implements ClienteAutenticacion {
  constructor(
    private readonly claveValida: string,
    private readonly token: string,
    private readonly perfil: PerfilRemoto,
  ) {}
  async iniciarSesion(_usuario: string, clave: string): Promise<string> {
    if (clave !== this.claveValida) {
      throw new ErrorAutenticacion('Usuario o contraseña incorrectos.');
    }
    return this.token;
  }
  async obtenerPerfil(token: string): Promise<PerfilRemoto> {
    if (token !== this.token) {
      throw new ErrorAutenticacion('Sesión no válida');
    }
    return this.perfil;
  }
}

export class FuenteMenuEnMemoria implements FuenteMenu {
  constructor(private readonly resultado: GrupoMenu[] | Error) {}
  async cargarGrupos(): Promise<GrupoMenu[]> {
    if (this.resultado instanceof Error) {
      throw this.resultado;
    }
    return this.resultado;
  }
}

export const CONFIGURACION_DE_PRUEBA: ConfiguracionShell = {
  apiUrl: '',
  rutaLogin: '/auth/login',
  rutaPerfil: '/auth/me',
  pantallaInicial: 'portada',
  camposLogin: { usuario: 'username', clave: 'password' },
  permisosPorRol: { ADMIN: ['*'] },
};
