import { ErrorApi, obtenerMensajeDeError } from '@facturacion-frontend/comun';

const ESTADO_NO_ENCONTRADO = 404;
export const AVISO_RIDE_PENDIENTE = 'El RIDE sale cuando el SRI autoriza el comprobante. Vuelve a intentarlo en unos segundos.';

/** Sin autorización todavía no hay RIDE (404): no es una falla, hay que esperar. */
export function esRidePendiente(error: unknown): boolean {
  return error instanceof ErrorApi && error.estado === ESTADO_NO_ENCONTRADO;
}

export function describirErrorRide(error: unknown): string {
  return esRidePendiente(error) ? AVISO_RIDE_PENDIENTE : obtenerMensajeDeError(error);
}
