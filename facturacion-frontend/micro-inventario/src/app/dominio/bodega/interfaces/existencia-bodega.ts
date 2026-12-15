/** Lo que un ítem tiene en una bodega. El total del ítem es la suma de sus bodegas. */
export interface ExistenciaBodega {
  readonly bodegaId: string;
  readonly bodegaCodigo: string;
  readonly bodegaNombre: string;
  readonly bodegaPrincipal: boolean;
  readonly cantidadDisponible: number;
  readonly cantidadReservada: number;
}
