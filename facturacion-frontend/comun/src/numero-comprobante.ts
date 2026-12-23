// Número visible de un comprobante (establecimiento-punto de emisión-secuencial, p. ej. 001-001-000000128) tomado de su
// clave de acceso de 49 dígitos: fecha (8), tipo (2), RUC (13), ambiente (1), serie (6) y secuencial (9).
const INICIO_SERIE = 24;
const DIGITOS_ESTABLECIMIENTO = 3;
const FIN_SERIE = 30;
const FIN_SECUENCIAL = 39;
const SEPARADOR = '-';
const SIN_NUMERO = '—';

export function armarNumeroDesdeClaveAcceso(claveAcceso: string | null | undefined): string {
  if (!claveAcceso || claveAcceso.length < FIN_SECUENCIAL) {
    return SIN_NUMERO;
  }
  const establecimiento = claveAcceso.slice(INICIO_SERIE, INICIO_SERIE + DIGITOS_ESTABLECIMIENTO);
  const puntoEmision = claveAcceso.slice(INICIO_SERIE + DIGITOS_ESTABLECIMIENTO, FIN_SERIE);
  return [establecimiento, puntoEmision, claveAcceso.slice(FIN_SERIE, FIN_SECUENCIAL)].join(SEPARADOR);
}
