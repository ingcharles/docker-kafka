import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { REPOSITORIO_CATALOGO, REPOSITORIO_EXCEPCIONES, REPOSITORIO_MENU, REPOSITORIO_MIEMBROS, REPOSITORIO_SEDES, SHELL } from './aplicacion/puertos';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';
import { RepositorioCatalogoHttp } from './infraestructura/repositorio-catalogo-http/repositorio-catalogo-http';
import { RepositorioExcepcionesHttp } from './infraestructura/repositorio-excepciones-http/repositorio-excepciones-http';
import { RepositorioMenuHttp } from './infraestructura/repositorio-menu-http/repositorio-menu-http';
import { RepositorioMiembrosHttp } from './infraestructura/repositorio-miembros-http/repositorio-miembros-http';
import { RepositorioSedesHttp } from './infraestructura/repositorio-sedes-http/repositorio-sedes-http';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    { provide: REPOSITORIO_MIEMBROS, useClass: RepositorioMiembrosHttp },
    { provide: REPOSITORIO_EXCEPCIONES, useClass: RepositorioExcepcionesHttp },
    { provide: REPOSITORIO_CATALOGO, useClass: RepositorioCatalogoHttp },
    { provide: REPOSITORIO_MENU, useClass: RepositorioMenuHttp },
    { provide: REPOSITORIO_SEDES, useClass: RepositorioSedesHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
