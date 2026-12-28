import type { NombresSaga } from './interfaces/nombres-saga';
import { obtenerTextoCatalogo } from './catalogo';
// Nombre de lo que registra la saga del orquestador en el historial de un comprobante, según los catálogos de la base.
// Lo usan los micros que muestran sagas (consulta de comprobantes y operaciones).

/** Un paso que el catálogo no trae se muestra tal cual, con su estado, para no esconder un paso nuevo del backend. */
export function describirPaso(nombre: string, estado: string, nombres: NombresSaga): string {
  return nombres.pasos.find((paso) => paso.valor === nombre)?.texto ?? `${nombre} (${obtenerTextoCatalogo(nombres.estados, estado)})`;
}
