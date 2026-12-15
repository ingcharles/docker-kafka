import type { DatosAnulacion } from '../../dominio/comprobante/interfaces/datos-anulacion';

/** Acciones sobre un comprobante ya emitido; cada una la valida su servicio (estado, rol, límites). */
export interface AccionesComprobante {
  /** Vuelve a enviar el RIDE y el XML al correo del comprador: envía un correo real. */
  reenviarCorreo(id: string): Promise<void>;
  /** Registra la anulación hecha en el portal del SRI (solo ADMIN). */
  anular(id: string, datos: DatosAnulacion): Promise<void>;
  /** El orquestador vuelve a mandar el último paso de una saga detenida. */
  reintentar(id: string): Promise<void>;
  /** sri-conector vuelve a consultar la autorización de un envío que agotó sus intentos. */
  reabrirConsulta(id: string): Promise<void>;
}
