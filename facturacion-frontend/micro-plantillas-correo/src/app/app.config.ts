import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { ESCRITURA_PLANTILLAS, LECTURA_PLANTILLAS, SHELL } from './aplicacion/puertos';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';
import { RepositorioPlantillasHttp } from './infraestructura/repositorio-plantillas-http/repositorio-plantillas-http';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    RepositorioPlantillasHttp,
    { provide: LECTURA_PLANTILLAS, useExisting: RepositorioPlantillasHttp },
    { provide: ESCRITURA_PLANTILLAS, useExisting: RepositorioPlantillasHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
