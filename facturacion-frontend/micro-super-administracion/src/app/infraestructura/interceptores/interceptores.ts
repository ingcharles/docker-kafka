import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { crearErrorApi, crearTraceparent, ESTADO_NO_AUTORIZADO } from '@facturacion-frontend/comun';
import { catchError, throwError } from 'rxjs';
import { avisarNoAutorizado, obtenerToken } from '../puente-shell/puente-shell';

const ENCABEZADO_AUTORIZACION = 'Authorization';

// Cada interceptor hace una sola cosa (responsabilidad única). Orden en app.config.ts.

/** Encabezado W3C traceparent para enlazar la petición con la traza del backend. */
export const interceptorTrazas: HttpInterceptorFn = (peticion, siguiente) =>
  siguiente(peticion.clone({ setHeaders: { traceparent: crearTraceparent() } }));

/** Agrega el token de sesión que guarda el shell, salvo que la petición ya traiga su propia credencial. */
export const interceptorAutenticacion: HttpInterceptorFn = (peticion, siguiente) => {
  if (peticion.headers.has(ENCABEZADO_AUTORIZACION)) {
    return siguiente(peticion); // la petición ya lleva su credencial (token de la empresa o de la plataforma)
  }
  const token = obtenerToken();
  return siguiente(token ? peticion.clone({ setHeaders: { [ENCABEZADO_AUTORIZACION]: `Bearer ${token}` } }) : peticion);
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
