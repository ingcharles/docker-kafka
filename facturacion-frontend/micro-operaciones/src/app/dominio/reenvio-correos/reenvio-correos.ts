export const LIMITE_REENVIO_MINIMO = 1;
export const LIMITE_REENVIO_MAXIMO = 500;
export const LIMITE_REENVIO_POR_DEFECTO = 100;
export const ERROR_LIMITE_REENVIO = `Los correos por vez son entre ${LIMITE_REENVIO_MINIMO} y ${LIMITE_REENVIO_MAXIMO}.`;

/** Mensaje si el límite no sirve (la API lo acota igual), o `null` si es válido. */
export function validarLimiteReenvio(limite: number): string | null {
  return Number.isInteger(limite) && limite >= LIMITE_REENVIO_MINIMO && limite <= LIMITE_REENVIO_MAXIMO ? null : ERROR_LIMITE_REENVIO;
}

/** Aviso del resultado del reenvío masivo. */
export function armarAvisoReenvio(solicitados: number): string {
  if (solicitados === 0) {
    return 'No hay correos fallidos que reenviar.';
  }
  return solicitados === 1
    ? 'Se mandó a reenviar 1 correo. El resultado aparece en unos segundos: actualiza el listado.'
    : `Se mandaron a reenviar ${solicitados} correos. El resultado aparece en unos segundos: actualiza el listado.`;
}
