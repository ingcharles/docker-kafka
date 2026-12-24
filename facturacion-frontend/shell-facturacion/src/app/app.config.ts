import { type ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { ALMACEN_TOKEN, RECUPERACION_CONTRASENA, CLIENTE_AUTENTICACION, CONFIGURACION_SHELL, FUENTE_MENU, FUENTE_TOKEN_EMPRESA, FUENTE_APARIENCIA } from './aplicacion/puertos';
import type { ConfiguracionShell } from './aplicacion/interfaces/configuracion-shell';
import { AlmacenTokenNavegador } from './infraestructura/almacen-token-navegador/almacen-token-navegador';
import { ClienteAutenticacionHttp } from './infraestructura/cliente-autenticacion-http/cliente-autenticacion-http';
import { FuenteMenuHttp } from './infraestructura/fuente-menu-http/fuente-menu-http';
import { FuenteTokenEmpresaHttp } from './infraestructura/fuente-token-empresa-http/fuente-token-empresa-http';
import { FuenteAparienciaHttp } from './infraestructura/fuente-apariencia-http/fuente-apariencia-http';
import { RecuperacionContrasenaHttp } from './infraestructura/recuperacion-contrasena-http/recuperacion-contrasena-http';
import { rutas } from './rutas';

// Raíz de composición: el único lugar que une cada puerto con su implementación (inversión de dependencias).
export function crearConfiguracionApp(configuracion: ConfiguracionShell): ApplicationConfig {
  return {
    providers: [
      provideBrowserGlobalErrorListeners(),
      provideRouter(rutas, withComponentInputBinding()),
      { provide: LOCALE_ID, useValue: 'es-EC' },
      { provide: CONFIGURACION_SHELL, useValue: configuracion },
      { provide: CLIENTE_AUTENTICACION, useFactory: () => new ClienteAutenticacionHttp(configuracion) },
      { provide: RECUPERACION_CONTRASENA, useFactory: () => new RecuperacionContrasenaHttp(configuracion) },
      { provide: ALMACEN_TOKEN, useClass: AlmacenTokenNavegador },
      { provide: FUENTE_MENU, useClass: FuenteMenuHttp },
      { provide: FUENTE_TOKEN_EMPRESA, useClass: FuenteTokenEmpresaHttp },
      { provide: FUENTE_APARIENCIA, useClass: FuenteAparienciaHttp },
    ],
  };
}
