import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { ACCIONES_COMPROBANTE, CATALOGO_TIPOS_COMPROBANTE, DESCARGA_COMPROBANTES, LECTURA_COMPROBANTES, LECTURA_HISTORIAL, SHELL } from './aplicacion/puertos';
import { AccionesComprobanteHttp } from './infraestructura/acciones-comprobante-http/acciones-comprobante-http';
import { CatalogoTiposComprobanteHttp } from './infraestructura/catalogo-tipos-comprobante-http/catalogo-tipos-comprobante-http';
import { HistorialHttp } from './infraestructura/historial-http/historial-http';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';
import { RepositorioComprobantesHttp } from './infraestructura/repositorio-comprobantes-http/repositorio-comprobantes-http';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    RepositorioComprobantesHttp,
    { provide: LECTURA_COMPROBANTES, useExisting: RepositorioComprobantesHttp },
    { provide: DESCARGA_COMPROBANTES, useExisting: RepositorioComprobantesHttp },
    { provide: LECTURA_HISTORIAL, useClass: HistorialHttp },
    { provide: ACCIONES_COMPROBANTE, useClass: AccionesComprobanteHttp },
    { provide: CATALOGO_TIPOS_COMPROBANTE, useClass: CatalogoTiposComprobanteHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
