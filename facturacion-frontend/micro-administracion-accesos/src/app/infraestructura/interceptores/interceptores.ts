import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { crearErrorApi, crearTraceparent, ESTADO_NO_AUTORIZADO } from '@facturacion-frontend/comun';
import { catchError, throwError } from 'rxjs';
import { avisarNoAutorizado, obtenerToken } from '../puente-shell/puente-shell';

// Cada interceptor hace una sola cosa (responsabilidad única). Orden en app.config.ts.

/** Encabezado W3C traceparent para enlazar la petición con la traza del backend. */
export const interceptorTrazas: HttpInterceptorFn = (peticion, siguiente) =>
  siguiente(peticion.clone({ setHeaders: { traceparent: crearTraceparent() } }));

/** Agrega el token que guarda el shell. */
export const interceptorAutenticacion: HttpInterceptorFn = (peticion, siguiente) => {
  const token = obtenerToken();
  return siguiente(token ? peticion.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : peticion);
};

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
