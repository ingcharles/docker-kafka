import { type ErrorHandler, Injectable, InjectionToken, inject } from '@angular/core';
import { reportarError } from './puente-navegador';

/** Nombre del micro, para etiquetar sus errores en la telemetría del shell. */
export const NOMBRE_MICRO = new InjectionToken<string>('NombreMicro');

// Errores no controlados: a la consola (desarrollo) y a la telemetría del shell (producción).
@Injectable()
export class ManejadorErrores implements ErrorHandler {
  private readonly micro = inject(NOMBRE_MICRO);

  handleError(error: unknown): void {
    console.error(error);
    reportarError(this.micro, error instanceof Error ? error.message : String(error));
  }
}
