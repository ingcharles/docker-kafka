import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { REPOSITORIO_CERTIFICADO, REPOSITORIO_EMPRESA, REPOSITORIO_ESTABLECIMIENTOS, SHELL } from './aplicacion/puertos';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';
import { RepositorioCertificadoHttp } from './infraestructura/repositorio-certificado-http/repositorio-certificado-http';
import { RepositorioEmpresaHttp } from './infraestructura/repositorio-empresa-http/repositorio-empresa-http';
import { RepositorioEstablecimientosHttp } from './infraestructura/repositorio-establecimientos-http/repositorio-establecimientos-http';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    { provide: REPOSITORIO_EMPRESA, useClass: RepositorioEmpresaHttp },
    { provide: REPOSITORIO_ESTABLECIMIENTOS, useClass: RepositorioEstablecimientosHttp },
    { provide: REPOSITORIO_CERTIFICADO, useClass: RepositorioCertificadoHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
