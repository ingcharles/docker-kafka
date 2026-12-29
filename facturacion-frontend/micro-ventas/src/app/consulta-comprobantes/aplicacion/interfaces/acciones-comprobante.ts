import type { CondicionAnulacion } from '../../dominio/comprobante/interfaces/condicion-anulacion';
import type { DatosAnulacion } from '../../dominio/comprobante/interfaces/datos-anulacion';

/** Acciones sobre un comprobante ya emitido; cada una la valida su servicio (estado, rol, límites). */
export interface AccionesComprobante {
  /** Vuelve a enviar el RIDE y el XML al correo del comprador: envía un correo real. */
  reenviarCorreo(id: string): Promise<void>;
  /** Si el comprobante se puede anular, hasta cuándo y si falta la aceptación del receptor. */
  consultarAnulacion(id: string): Promise<CondicionAnulacion>;
  /** Registra la anulación hecha en el portal del SRI (solo ADMIN). */
  anular(id: string, datos: DatosAnulacion): Promise<void>;
  /** El orquestador vuelve a mandar el último paso de una saga detenida. */
  reintentar(id: string): Promise<void>;
  /** Reenvía el correo de las notificaciones fallidas de la empresa, hasta `limite` por llamada: envía correos reales. Devuelve cuántos se mandaron a reenviar. */
  reenviarCorreosFallidos(limite: number): Promise<number>;
  /** sri-conector vuelve a consultar la autorización de un envío que agotó sus intentos. */
  reabrirConsulta(id: string): Promise<void>;
}
