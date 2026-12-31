import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { REPOSITORIO_CATALOGOS_SRI, REPOSITORIO_EMPRESAS, REPOSITORIO_MENU, REPOSITORIO_ROLES, REPOSITORIO_SUSCRIPCIONES, SHELL } from './aplicacion/puertos';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';
import { RepositorioCatalogosSriHttp } from './infraestructura/repositorio-catalogos-sri-http/repositorio-catalogos-sri-http';
import { RepositorioEmpresasHttp } from './infraestructura/repositorio-empresas-http/repositorio-empresas-http';
import { RepositorioMenuHttp } from './infraestructura/repositorio-menu-http/repositorio-menu-http';
import { RepositorioRolesHttp } from './infraestructura/repositorio-roles-http/repositorio-roles-http';
import { RepositorioSuscripcionesHttp } from './infraestructura/repositorio-suscripciones-http/repositorio-suscripciones-http';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    { provide: REPOSITORIO_CATALOGOS_SRI, useClass: RepositorioCatalogosSriHttp },
    { provide: REPOSITORIO_EMPRESAS, useClass: RepositorioEmpresasHttp },
    { provide: REPOSITORIO_ROLES, useClass: RepositorioRolesHttp },
    { provide: REPOSITORIO_MENU, useClass: RepositorioMenuHttp },
    { provide: REPOSITORIO_SUSCRIPCIONES, useClass: RepositorioSuscripcionesHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
