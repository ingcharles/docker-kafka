// Puertos del shell: lo que la aplicación necesita del exterior. Las implementaciones viven en infraestructura
// y se conectan en app.config.ts (raíz de composición). Las pruebas los reemplazan con dobles en memoria.
import { InjectionToken } from '@angular/core';
import type { ConfiguracionShell } from './interfaces/configuracion-shell';
import type { ClienteAutenticacion } from './interfaces/cliente-autenticacion';
import type { AlmacenToken } from './interfaces/almacen-token';
import type { FuenteMenu } from './interfaces/fuente-menu';
import type { FuenteTokenEmpresa } from './interfaces/fuente-token-empresa';
import type { RecuperacionContrasena } from './interfaces/recuperacion-contrasena';
import type { FuenteApariencia } from './interfaces/fuente-apariencia';

export const CONFIGURACION_SHELL = new InjectionToken<ConfiguracionShell>('ConfiguracionShell');

/** Credenciales rechazadas o sesión inválida (401/403): no es un fallo del sistema. */
export class ErrorAutenticacion extends Error {}

export const CLIENTE_AUTENTICACION = new InjectionToken<ClienteAutenticacion>('ClienteAutenticacion');

export const ALMACEN_TOKEN = new InjectionToken<AlmacenToken>('AlmacenToken');

export const FUENTE_MENU = new InjectionToken<FuenteMenu>('FuenteMenu');

export const FUENTE_TOKEN_EMPRESA = new InjectionToken<FuenteTokenEmpresa>('FuenteTokenEmpresa');

export const RECUPERACION_CONTRASENA = new InjectionToken<RecuperacionContrasena>('RecuperacionContrasena');

export const FUENTE_APARIENCIA = new InjectionToken<FuenteApariencia>('FuenteApariencia');
