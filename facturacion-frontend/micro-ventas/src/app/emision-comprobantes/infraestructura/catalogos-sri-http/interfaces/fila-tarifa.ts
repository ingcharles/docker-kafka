import type { TipoTarifa } from '../../../dominio/calculo/tipos/tipo-tarifa';

/** Filas tal como las devuelve la API: columnas con el nombre de la tabla; los decimales llegan como texto. */
export interface FilaTarifa {
  readonly impuesto_codigo: string;
  readonly codigo_porcentaje: string;
  readonly descripcion: string;
  readonly tarifa: string | number;
  readonly tipo_tarifa: TipoTarifa;
}
