import { describirPaso, type NombresSaga } from '@facturacion-frontend/comun';
import type { EventoSaga } from './interfaces/evento-saga';
import type { FiltroSagas } from './interfaces/filtro-sagas';
import type { Saga } from './interfaces/saga';

/** Estado de la saga cuyo correo falló: es el que reenvía el reenvío masivo. */
export const ESTADO_NOTIFICACION_FALLIDA = 'NOTIFICACION_FALLIDA';
/** La saga se detuvo esperando la respuesta de otro servicio (o expiró): el orquestador puede volver a mandar su último comando. */
const ESTADOS_REINTENTABLES: readonly string[] = ['STOCK_PENDIENTE', 'STOCK_RESERVADO', 'CREADO', 'FIRMADO', 'EXPIRADA'];
export const LONGITUD_CLAVE_ACCESO = 49;
const SOLO_DIGITOS = /^\d+$/;

export const ERROR_RANGO_FECHAS = 'La fecha «desde» no puede ser posterior a «hasta».';
export const ERROR_CLAVE_ACCESO = `La clave de acceso tiene ${LONGITUD_CLAVE_ACCESO} dígitos.`;

export function puedeReintentar(estado: string): boolean {
  return ESTADOS_REINTENTABLES.includes(estado);
}

/** Mensajes de los filtros que la API rechazaría; vacío si están bien. */
export function validarFiltros(filtros: FiltroSagas): string[] {
  const errores: string[] = [];
  if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
    errores.push(ERROR_RANGO_FECHAS);
  }
  if (filtros.claveAcceso && !(SOLO_DIGITOS.test(filtros.claveAcceso) && filtros.claveAcceso.length === LONGITUD_CLAVE_ACCESO)) {
    errores.push(ERROR_CLAVE_ACCESO);
  }
  return errores;
}

/** Los pasos de la saga en orden de fecha, con su nombre en español. */
export function armarLineaDeTiempo(saga: Saga, nombres: NombresSaga): EventoSaga[] {
  return [...saga.steps]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((paso) => ({ fecha: paso.createdAt, texto: describirPaso(paso.stepName, paso.status, nombres) }));
}
