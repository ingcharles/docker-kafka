import type { TipoItem } from '../tipos/tipo-item';

export interface Item {
  readonly id: string;
  readonly ruc: string;
  readonly tipo: TipoItem;
  readonly categoriaId: string | null;
  readonly codigoPrincipal: string;
  readonly codigoAuxiliar: string | null;
  readonly descripcion: string;
  readonly precioUnitario: number;
  readonly unidadMedida: string | null;
  readonly cantidadDisponible: number;
  readonly cantidadReservada: number;
  readonly stockMinimo: number;
  readonly activo: boolean;
  readonly codigoPorcentajeIva: string;
  readonly codigoIce: string | null;
  readonly codigoIrbpnr: string | null;
}
