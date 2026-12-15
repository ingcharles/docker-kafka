import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { crearErrorApi, crearTraceparent, ESTADO_NO_AUTORIZADO } from '@facturacion-frontend/comun';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { avisarNoAutorizado, obtenerCredencialEmpresa, obtenerToken } from './puente-navegador';
import type { TipoCredencial } from './tipos/tipo-credencial';
import type { ElegirCredencial } from './tipos/elegir-credencial';

// Cada interceptor hace una sola cosa (responsabilidad única). El orden va en app.config.ts.

const ENCABEZADO_AUTORIZACION = 'Authorization';

/** Encabezado W3C traceparent para enlazar la petición con la traza del backend. */
export const interceptorTrazas: HttpInterceptorFn = (peticion, siguiente) =>
  siguiente(peticion.clone({ setHeaders: { traceparent: crearTraceparent() } }));

/** Convierte cualquier error HTTP en ErrorApi (código y texto del catálogo) y avisa al shell ante un 401. */
export const interceptorErrores: HttpInterceptorFn = (peticion, siguiente) =>
  siguiente(peticion).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }
      if (error.status === ESTADO_NO_AUTORIZADO) {
        avisarNoAutorizado();
      }
      return throwError(() => crearErrorApi(error.status, error.error));
    }),
  );

/**
 * Agrega la credencial que guarda y renueva el shell; el micro solo la pide. Una petición que ya trae su
 * `Authorization` (por ejemplo el token de plataforma) se respeta. `credencial` es fija o se elige por URL.
 */
export function crearInterceptorAutenticacion(credencial: TipoCredencial | ElegirCredencial): HttpInterceptorFn {
  return (peticion, siguiente) => {
    if (peticion.headers.has(ENCABEZADO_AUTORIZACION)) {
      return siguiente(peticion);
    }
    const tipo = typeof credencial === 'function' ? credencial(peticion.url) : credencial;
    return from(Promise.resolve(tipo)).pipe(
      switchMap((elegido) => from(obtenerTokenDe(elegido))),
      switchMap((token) => siguiente(token ? peticion.clone({ setHeaders: { [ENCABEZADO_AUTORIZACION]: `Bearer ${token}` } }) : peticion)),
    );
  };
}

async function obtenerTokenDe(tipo: TipoCredencial): Promise<string | null> {
  return tipo === 'sesion' ? obtenerToken() : ((await obtenerCredencialEmpresa())?.token ?? null);
}
