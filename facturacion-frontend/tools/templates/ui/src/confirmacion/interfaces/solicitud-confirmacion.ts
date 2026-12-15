import type { OpcionesConfirmacion } from './opciones-confirmacion';

export interface SolicitudConfirmacion extends Required<OpcionesConfirmacion> {
  resolver: (aceptado: boolean) => void;
}
