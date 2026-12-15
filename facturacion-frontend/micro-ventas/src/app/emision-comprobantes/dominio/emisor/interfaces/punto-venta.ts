import type { Establecimiento } from './establecimiento';
import type { PuntoEmision } from './punto-emision';

export interface PuntoVenta {
  readonly establecimiento: Establecimiento;
  readonly puntoEmision: PuntoEmision;
}
