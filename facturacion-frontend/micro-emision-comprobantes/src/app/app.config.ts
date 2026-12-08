import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BUSQUEDA_CLIENTES, BUSQUEDA_ITEMS, CATALOGOS_SRI, EMISION_FACTURA, LECTURA_EMISOR, SHELL } from './aplicacion/puertos';
import { BusquedaClientesHttp, BusquedaItemsHttp } from './infraestructura/busqueda-http/busqueda-http';
import { CatalogosSriHttp } from './infraestructura/catalogos-sri-http/catalogos-sri-http';
import { EmisionFacturaHttp } from './infraestructura/emision-factura-http/emision-factura-http';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';
import { RepositorioEmisorHttp } from './infraestructura/repositorio-emisor-http/repositorio-emisor-http';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    { provide: LECTURA_EMISOR, useClass: RepositorioEmisorHttp },
    { provide: CATALOGOS_SRI, useClass: CatalogosSriHttp },
    { provide: BUSQUEDA_ITEMS, useClass: BusquedaItemsHttp },
    { provide: BUSQUEDA_CLIENTES, useClass: BusquedaClientesHttp },
    { provide: EMISION_FACTURA, useClass: EmisionFacturaHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
