import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { crearErrorApi, crearTraceparent, ESTADO_NO_AUTORIZADO } from '@facturacion-frontend/comun';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { avisarNoAutorizado, obtenerCredencialEmpresa } from '../puente-shell/puente-shell';

// Cada interceptor hace una sola cosa (responsabilidad única). Orden en app.config.ts.

/** Encabezado W3C traceparent para enlazar la petición con la traza del backend. */
export const interceptorTrazas: HttpInterceptorFn = (peticion, siguiente) =>
  siguiente(peticion.clone({ setHeaders: { traceparent: crearTraceparent() } }));

/** Agrega el token de la empresa activa: lo guarda y renueva el shell, el micro solo lo pide. */
export const interceptorAutenticacion: HttpInterceptorFn = (peticion, siguiente) =>
  from(obtenerCredencialEmpresa()).pipe(
    switchMap((credencial) =>
      siguiente(credencial ? peticion.clone({ setHeaders: { Authorization: `Bearer ${credencial.token}` } }) : peticion),
    ),
  );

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
