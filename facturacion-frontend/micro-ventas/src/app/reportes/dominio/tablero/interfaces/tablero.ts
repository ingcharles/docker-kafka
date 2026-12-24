import type { Observado } from './observado';
import type { Posicion } from './posicion';
import type { ResumenComprobantes } from './resumen-comprobantes';
import type { VentaNeta } from './venta-neta';

/** Todo lo que muestra el tablero de decisiones para un período. */
export interface Tablero {
  readonly resumen: ResumenComprobantes;
  readonly ventas: readonly VentaNeta[];
  /** Venta neta del período anterior de igual duración. */
  readonly ventaNetaAnterior: number;
  readonly clientes: readonly Posicion[];
  readonly items: readonly Posicion[];
  readonly formasPago: readonly Posicion[];
  readonly observados: readonly Observado[];
  readonly totalObservados: number;
}
