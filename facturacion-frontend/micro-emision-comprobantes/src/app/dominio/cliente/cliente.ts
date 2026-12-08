import type { Comprador } from '../factura/factura';
import { IDENTIFICACION_CONSUMIDOR_FINAL, RAZON_SOCIAL_CONSUMIDOR_FINAL, TIPO_CONSUMIDOR_FINAL } from '../identificacion/identificacion';

/** Cliente guardado de la empresa (comprobantes-service, /clientes). */
export interface Cliente {
  readonly id: string;
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly correo: string | null;
  readonly direccion: string | null;
}

export const COMPRADOR_VACIO: Comprador = { tipoIdentificacion: '', identificacion: '', razonSocial: '', direccion: '', correo: '' };

export const CONSUMIDOR_FINAL: Comprador = {
  tipoIdentificacion: TIPO_CONSUMIDOR_FINAL,
  identificacion: IDENTIFICACION_CONSUMIDOR_FINAL,
  razonSocial: RAZON_SOCIAL_CONSUMIDOR_FINAL,
  direccion: '',
  correo: '',
};

export function aComprador(cliente: Cliente): Comprador {
  return {
    tipoIdentificacion: cliente.tipoIdentificacion,
    identificacion: cliente.identificacion,
    razonSocial: cliente.razonSocial,
    direccion: cliente.direccion ?? '',
    correo: cliente.correo ?? '',
  };
}
