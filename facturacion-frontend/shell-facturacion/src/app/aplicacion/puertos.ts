// Puertos del shell: lo que la aplicación necesita del exterior. Las implementaciones viven en infraestructura
// y se conectan en app.config.ts (raíz de composición). Las pruebas los reemplazan con dobles en memoria.
import { InjectionToken } from '@angular/core';
import type { ResultadoMenu } from '../dominio/menu/menu';
import type { PerfilRemoto, PermisosPorRol, TokenEmpresa } from '../dominio/sesion/sesion';

export interface ConfiguracionTelemetria {
  url: string;
  aplicacion: string;
  version: string;
  ambiente: string;
}

/** public/config.json: se lee al arrancar (en el contenedor se genera desde variables de entorno). */
export interface ConfiguracionShell {
  apiUrl: string;
  rutaLogin: string;
  rutaPerfil: string;
  /** Ruta de `GET /usuarios/me/menu`: si se indica, el menú, los iconos y los permisos salen de la API; si no, de mfes.json y menu.json. */
  rutaMenu?: string;
  /** Ruta para pedir el token de una empresa; `{ruc}` se reemplaza por el RUC. */
  rutaTokenEmpresa?: string;
  /** 'portada' muestra las tarjetas de módulos; 'primera' abre la primera pantalla permitida. */
  pantallaInicial: 'portada' | 'primera';
  /** Nombres de los campos del login en la API. */
  camposLogin: { usuario: string; clave: string };
  ayudaLogin?: string;
  permisosPorRol?: PermisosPorRol;
  colorMarca?: string;
  telemetria?: ConfiguracionTelemetria;
}

export const CONFIGURACION_SHELL = new InjectionToken<ConfiguracionShell>('ConfiguracionShell');

/** Credenciales rechazadas o sesión inválida (401/403): no es un fallo del sistema. */
export class ErrorAutenticacion extends Error {}

export interface ClienteAutenticacion {
  /** Devuelve el token emitido por la API. */
  iniciarSesion(usuario: string, clave: string): Promise<string>;
  obtenerPerfil(token: string): Promise<PerfilRemoto>;
}

export const CLIENTE_AUTENTICACION = new InjectionToken<ClienteAutenticacion>('ClienteAutenticacion');

export interface AlmacenToken {
  leer(): string | null;
  guardar(token: string): void;
  borrar(): void;
}

export const ALMACEN_TOKEN = new InjectionToken<AlmacenToken>('AlmacenToken');

export interface FuenteMenu {
  /** `ruc` = empresa activa: con ella se suman los permisos de su rol allí. */
  cargarGrupos(permisos: readonly string[], ruc?: string): Promise<ResultadoMenu>;
}

export const FUENTE_MENU = new InjectionToken<FuenteMenu>('FuenteMenu');

/** Pide a la API el token con el que se opera una empresa (con el rol que el usuario tiene en ella). */
export interface FuenteTokenEmpresa {
  obtener(ruc: string, tokenSesion: string): Promise<TokenEmpresa>;
}

export const FUENTE_TOKEN_EMPRESA = new InjectionToken<FuenteTokenEmpresa>('FuenteTokenEmpresa');
