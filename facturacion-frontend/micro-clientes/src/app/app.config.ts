import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { CATALOGO_TIPOS_IDENTIFICACION, ESCRITURA_CLIENTES, LECTURA_CLIENTES, SHELL } from './aplicacion/puertos';
import { CatalogoTiposIdentificacionHttp } from './infraestructura/catalogo-tipos-identificacion-http/catalogo-tipos-identificacion-http';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';
import { RepositorioClientesHttp } from './infraestructura/repositorio-clientes-http/repositorio-clientes-http';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    RepositorioClientesHttp,
    { provide: LECTURA_CLIENTES, useExisting: RepositorioClientesHttp },
    { provide: ESCRITURA_CLIENTES, useExisting: RepositorioClientesHttp },
    { provide: CATALOGO_TIPOS_IDENTIFICACION, useClass: CatalogoTiposIdentificacionHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
