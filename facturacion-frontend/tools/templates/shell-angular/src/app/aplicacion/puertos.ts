// Puertos del shell: lo que la aplicación necesita del exterior. Las implementaciones viven en infraestructura
// y se conectan en app.config.ts (raíz de composición). Las pruebas los reemplazan con dobles en memoria.
import { InjectionToken } from '@angular/core';
import type { GrupoMenu } from '../dominio/menu/menu';
import type { PerfilRemoto, PermisosPorRol } from '../dominio/sesion/sesion';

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
  cargarGrupos(permisos: readonly string[]): Promise<GrupoMenu[]>;
}

export const FUENTE_MENU = new InjectionToken<FuenteMenu>('FuenteMenu');
