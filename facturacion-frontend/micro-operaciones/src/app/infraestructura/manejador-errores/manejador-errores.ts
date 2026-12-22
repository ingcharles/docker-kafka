import { type ErrorHandler, Injectable } from '@angular/core';
import { reportarError } from '../puente-shell/puente-shell';

// Errores no controlados: a la consola (desarrollo) y a la telemetría del shell (producción).
@Injectable()
export class ManejadorErrores implements ErrorHandler {
  handleError(error: unknown): void {
    console.error(error);
    reportarError(error instanceof Error ? error.message : String(error));
  }
}
