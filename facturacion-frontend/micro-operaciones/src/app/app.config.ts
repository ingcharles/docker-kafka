import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { ACCIONES_SAGAS, CATALOGOS_PASOS_SAGA, CATALOGO_ESTADOS_SAGA, LECTURA_SAGAS, SHELL } from './aplicacion/puertos';
import { AccionesSagasHttp } from './infraestructura/acciones-sagas-http/acciones-sagas-http';
import { CatalogoEstadosSagaHttp } from './infraestructura/catalogo-estados-saga-http/catalogo-estados-saga-http';
import { CatalogosPasosSagaHttp } from './infraestructura/catalogos-pasos-saga-http/catalogos-pasos-saga-http';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { LecturaSagasHttp } from './infraestructura/lectura-sagas-http/lectura-sagas-http';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    { provide: LECTURA_SAGAS, useClass: LecturaSagasHttp },
    { provide: ACCIONES_SAGAS, useClass: AccionesSagasHttp },
    { provide: CATALOGO_ESTADOS_SAGA, useClass: CatalogoEstadosSagaHttp },
    { provide: CATALOGOS_PASOS_SAGA, useClass: CatalogosPasosSagaHttp },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
