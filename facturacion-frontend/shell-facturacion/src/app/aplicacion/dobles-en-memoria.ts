// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato que las implementaciones reales.
import type { OpcionMenu } from '../dominio/menu/interfaces/opcion-menu';
import type { ResultadoMenu } from '../dominio/menu/interfaces/resultado-menu';
import type { AltaSegundoFactor } from '../dominio/sesion/interfaces/alta-segundo-factor';
import type { DesafioAcceso } from '../dominio/sesion/interfaces/desafio-acceso';
import type { EmpresaSesion } from '../dominio/sesion/interfaces/empresa-sesion';
import type { PaginaEmpresas } from '../dominio/sesion/interfaces/pagina-empresas';
import type { PerfilRemoto } from '../dominio/sesion/interfaces/perfil-remoto';
import type { SesionSegundoFactor } from '../dominio/sesion/interfaces/sesion-segundo-factor';
import type { TokenEmpresa } from '../dominio/sesion/interfaces/token-empresa';
import { ErrorAutenticacion } from './puertos';
import type { AlmacenToken } from './interfaces/almacen-token';
import type { ClienteAutenticacion } from './interfaces/cliente-autenticacion';
import type { ConfiguracionShell } from './interfaces/configuracion-shell';
import type { FuenteMenu } from './interfaces/fuente-menu';
import type { FuenteTokenEmpresa } from './interfaces/fuente-token-empresa';
import type { Apariencia } from './interfaces/apariencia';
import type { FuenteApariencia } from './interfaces/fuente-apariencia';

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

export const CODIGO_VALIDO = '123456';

export class ClienteAutenticacionEnMemoria implements ClienteAutenticacion {
  constructor(
    private readonly claveValida: string,
    private readonly token: string,
    private readonly perfil: PerfilRemoto,
    private readonly segundoFactor?: DesafioAcceso,
    /** Las páginas de empresas que siguen a la primera (la que trae el perfil). */
    private readonly paginasSiguientes: readonly EmpresaSesion[][] = [],
  ) {}
  async listarEmpresas(_token: string, pagina: number): Promise<PaginaEmpresas> {
    return { empresas: [...(this.paginasSiguientes[pagina - 1] ?? [])], hayMas: pagina < this.paginasSiguientes.length };
  }
  async iniciarSesion(_usuario: string, clave: string): Promise<string | DesafioAcceso> {
    if (clave !== this.claveValida) {
      throw new ErrorAutenticacion('Usuario o contraseña incorrectos.');
    }
    return this.segundoFactor ?? this.token;
  }
  async prepararSegundoFactor(): Promise<AltaSegundoFactor> {
    return { secreto: 'SECRETO', codigoQr: 'data:image/svg+xml;base64,' };
  }
  async verificarSegundoFactor(desafio: string, codigo: string): Promise<SesionSegundoFactor> {
    if (desafio !== this.segundoFactor?.desafio || codigo !== CODIGO_VALIDO) {
      throw new ErrorAutenticacion('El código no es correcto');
    }
    return { token: this.token, ...(this.segundoFactor.requiereAlta ? { codigosRecuperacion: ['AAAA-BBBB'] } : {}) };
  }
  async obtenerPerfil(token: string): Promise<PerfilRemoto> {
    if (token !== this.token) {
      throw new ErrorAutenticacion('Sesión no válida');
    }
    return this.perfil;
  }
}

export class FuenteMenuEnMemoria implements FuenteMenu {
  constructor(
    private readonly resultado: OpcionMenu[] | Error,
    private readonly permisos?: string[],
  ) {}
  rucsPedidos: (string | undefined)[] = [];

  async cargarMenu(_permisos?: readonly string[], ruc?: string): Promise<ResultadoMenu> {
    this.rucsPedidos.push(ruc);
    if (this.resultado instanceof Error) {
      throw this.resultado;
    }
    return { menu: this.resultado, permisos: this.permisos };
  }
}

export const CONFIGURACION_DE_PRUEBA: ConfiguracionShell = {
  rutaRecuperarContrasena: '/recuperar',
  rutaRestablecerContrasena: '/restablecer',
  rutaCambiarContrasena: '/cambiar',
  apiUrl: '',
  rutaLogin: '/auth/login',
  rutaPerfil: '/auth/me',
  pantallaInicial: 'portada',
  camposLogin: { usuario: 'username', clave: 'password' },
  permisosPorRol: { ADMIN: ['*'] },
};

export class FuenteTokenEmpresaEnMemoria implements FuenteTokenEmpresa {
  readonly pedidos: string[] = [];
  constructor(private readonly duracionMs = 30 * 60_000) {}
  async obtener(ruc: string): Promise<TokenEmpresa> {
    this.pedidos.push(ruc);
    return { ruc, token: `token-${ruc}-${this.pedidos.length}`, venceEn: Date.now() + this.duracionMs };
  }
}

/** El color y el logo que cada empresa (RUC) tiene configurados. */
export class FuenteAparienciaEnMemoria implements FuenteApariencia {
  readonly pedidos: string[] = [];
  constructor(
    private readonly colores: Readonly<Record<string, string>> = {},
    private readonly logos: Readonly<Record<string, string>> = {},
  ) {}
  async obtener(ruc: string): Promise<Apariencia> {
    this.pedidos.push(ruc);
    return { claseColor: this.colores[ruc] ?? null, logo: this.logos[ruc] ?? null };
  }
}
