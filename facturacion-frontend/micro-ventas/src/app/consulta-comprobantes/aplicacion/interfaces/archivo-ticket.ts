import type { Archivo } from './archivo';

/** El ticket descargado y el ancho (mm) del papel con que se armó. */
export interface ArchivoTicket extends Archivo {
  anchoMm: number;
}
