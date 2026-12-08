import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { REPOSITORIO_API_KEYS, REPOSITORIO_EMPRESAS, REPOSITORIO_PERFIL, SHELL } from './aplicacion/puertos';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';
import { RepositorioApiKeysHttp } from './infraestructura/repositorio-api-keys-http/repositorio-api-keys-http';
import { RepositorioEmpresasHttp } from './infraestructura/repositorio-empresas-http/repositorio-empresas-http';
import { RepositorioPerfilHttp } from './infraestructura/repositorio-perfil-http/repositorio-perfil-http';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    { provide: REPOSITORIO_EMPRESAS, useClass: RepositorioEmpresasHttp },
    { provide: REPOSITORIO_API_KEYS, useClass: RepositorioApiKeysHttp },
    { provide: REPOSITORIO_PERFIL, useClass: RepositorioPerfilHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
