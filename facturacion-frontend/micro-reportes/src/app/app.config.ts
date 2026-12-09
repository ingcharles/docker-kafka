import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { CATALOGO_TIPOS_COMPROBANTE, LECTURA_REPORTES, SHELL } from './aplicacion/puertos';
import { CatalogoTiposComprobanteHttp } from './infraestructura/catalogo-tipos-comprobante-http/catalogo-tipos-comprobante-http';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { LecturaReportesHttp } from './infraestructura/lectura-reportes-http/lectura-reportes-http';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    { provide: LECTURA_REPORTES, useClass: LecturaReportesHttp },
    { provide: CATALOGO_TIPOS_COMPROBANTE, useClass: CatalogoTiposComprobanteHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
