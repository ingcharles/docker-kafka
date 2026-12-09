// Identificación de una persona (Tabla 6 del SRI): comprador de un comprobante o cliente. Mismas reglas que
// IdentificacionValidador de comprobantes-service: tipo y longitud, sin dígito verificador (el servidor no lo exige y
// la pantalla no debe ser más estricta que la API).

export const TIPO_RUC = '04';
export const TIPO_CEDULA = '05';
export const TIPO_PASAPORTE = '06';
export const TIPO_CONSUMIDOR_FINAL = '07';
export const TIPO_IDENTIFICACION_EXTERIOR = '08';

/** Consumidor final: un número fijo que solo vale con su tipo. */
export const IDENTIFICACION_CONSUMIDOR_FINAL = '9999999999999';
export const RAZON_SOCIAL_CONSUMIDOR_FINAL = 'CONSUMIDOR FINAL';

/** Longitud exacta y solo dígitos; pasaporte e identificación del exterior son de formato libre. */
const LONGITUD_POR_TIPO: Readonly<Record<string, number>> = { [TIPO_RUC]: 13, [TIPO_CEDULA]: 10 };
const SOLO_DIGITOS = /^\d+$/;

export const ERROR_TIPO_IDENTIFICACION = 'Elige el tipo de identificación.';
export const ERROR_IDENTIFICACION_VACIA = 'Escribe la identificación.';
export const ERROR_NUMERO_CONSUMIDOR_FINAL = `La identificación ${IDENTIFICACION_CONSUMIDOR_FINAL} solo es válida para consumidor final.`;
export const ERROR_CONSUMIDOR_FINAL = `Consumidor final lleva la identificación ${IDENTIFICACION_CONSUMIDOR_FINAL}.`;

export function armarErrorLongitud(longitud: number): string {
  return `La identificación debe tener ${longitud} dígitos.`;
}

export function esConsumidorFinal(tipo: string): boolean {
  return tipo === TIPO_CONSUMIDOR_FINAL;
}

export function validarIdentificacion(tipo: string, identificacion: string): string[] {
  const numero = identificacion.trim();
  if (!tipo) {
    return [ERROR_TIPO_IDENTIFICACION];
  }
  if (!numero) {
    return [ERROR_IDENTIFICACION_VACIA];
  }
  if (numero === IDENTIFICACION_CONSUMIDOR_FINAL && !esConsumidorFinal(tipo)) {
    return [ERROR_NUMERO_CONSUMIDOR_FINAL];
  }
  if (esConsumidorFinal(tipo)) {
    return numero === IDENTIFICACION_CONSUMIDOR_FINAL ? [] : [ERROR_CONSUMIDOR_FINAL];
  }
  const longitud = LONGITUD_POR_TIPO[tipo];
  if (longitud !== undefined && (numero.length !== longitud || !SOLO_DIGITOS.test(numero))) {
    return [armarErrorLongitud(longitud)];
  }
  return [];
}
