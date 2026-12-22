// Nombres en español de lo que registra la saga del orquestador en el historial de un comprobante: los eventos que recibe,
// los comandos que envía y sus notas de auditoría. Lo que no se conoce se muestra tal cual, para no esconder un paso nuevo.
// Lo usan los micros que muestran sagas (consulta de comprobantes y operaciones).

/** Eventos que llegan al orquestador (estado RECEIVED), comandos que envía (SENT) y notas de auditoría (NOTA). */
const NOMBRES_PASO: Readonly<Record<string, string>> = {
  ComprobanteCreado: 'Comprobante creado',
  ComprobanteFirmado: 'Comprobante firmado',
  FirmaFallida: 'Falló la firma del comprobante',
  ComprobanteAutorizado: 'Comprobante autorizado',
  ComprobanteAnulado: 'Comprobante anulado',
  SriRecibido: 'El SRI recibió el comprobante',
  SriRechazadoRecepcion: 'El SRI devolvió el comprobante en recepción',
  SriAutorizado: 'El SRI autorizó el comprobante',
  SriNoAutorizado: 'El SRI no autorizó el comprobante',
  NotificacionEnviada: 'Correo enviado al comprador',
  NotificacionFallida: 'Falló el envío del correo',
  StockReservado: 'Stock reservado',
  StockNoDisponible: 'No hay stock suficiente',
  FirmarComprobante: 'Se pidió firmar el comprobante',
  EnviarComprobante: 'Se pidió enviar el comprobante al SRI',
  ReservarStock: 'Se pidió reservar el stock',
  StockCONFIRMAR: 'Se pidió confirmar la salida del stock',
  StockLIBERAR: 'Se pidió liberar el stock reservado',
  REENVIAR_NOTIFICACION: 'Se pidió reenviar el correo',
  MARCAR_FIRMADO: 'Se registró el comprobante como firmado',
  MARCAR_FIRMA_FALLIDA: 'Se registró la firma como fallida',
  MARCAR_AUTORIZADO: 'Se registró el comprobante como autorizado',
  MARCAR_NO_AUTORIZADO: 'Se registró el comprobante como no autorizado',
  MARCAR_NOTIFICADO: 'Se registró el correo como enviado',
  MARCAR_STOCK_INSUFICIENTE: 'Se registró el comprobante como sin stock suficiente',
  'ORQ-201': 'Reintento automático del proceso',
  'ORQ-203': 'Reenvío automático del correo',
  'ORQ-301': 'El correo no respondió a tiempo',
  'ORQ-401': 'El proceso quedó sin respuesta y requiere revisión manual',
  'ORQ-402': 'Falló un reintento automático',
};

/** Estado de un paso del orquestador, para los pasos que no están en NOMBRES_PASO. */
const NOMBRES_ESTADO_PASO: Readonly<Record<string, string>> = { RECEIVED: 'recibido', SENT: 'enviado', NOTA: 'nota' };

export function describirPaso(nombre: string, estado: string): string {
  return NOMBRES_PASO[nombre] ?? `${nombre} (${NOMBRES_ESTADO_PASO[estado] ?? estado})`;
}
