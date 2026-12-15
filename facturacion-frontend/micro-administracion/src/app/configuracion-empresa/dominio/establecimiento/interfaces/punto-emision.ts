export interface PuntoEmision {
  readonly id: string;
  readonly codigo: string;
  readonly descripcion: string | null;
  readonly activo: boolean;
}
