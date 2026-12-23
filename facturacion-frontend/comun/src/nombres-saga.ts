// Nombres en español de lo que registra la saga del orquestador en el historial de un comprobante: los eventos que recibe,
// los comandos que envía y sus notas de auditoría. Lo que no se conoce se muestra tal cual, para no esconder un paso nuevo.
// Lo usan los micros que muestran sagas (consulta de comprobantes y operaciones).

/** Eventos que llegan al orquestador (estado RECIBIDO), comandos que envía (ENVIADO) y notas de auditoría (NOTA). */
const NOMBRES_PASO: Readonly<Record<string, string>> = {
  COMPROBANTE_CREADO: 'Comprobante creado',
  COMPROBANTE_FIRMADO: 'Comprobante firmado',
  FIRMA_FALLIDA: 'Falló la firma del comprobante',
  COMPROBANTE_AUTORIZADO: 'Comprobante autorizado',
  COMPROBANTE_ANULADO: 'Comprobante anulado',
  SRI_RECIBIDO: 'El SRI recibió el comprobante',
  SRI_RECHAZADO_RECEPCION: 'El SRI devolvió el comprobante en recepción',
  SRI_AUTORIZADO: 'El SRI autorizó el comprobante',
  SRI_NO_AUTORIZADO: 'El SRI no autorizó el comprobante',
  NOTIFICACION_ENVIADA: 'Correo enviado al comprador',
  NOTIFICACION_FALLIDA: 'Falló el envío del correo',
  STOCK_RESERVADO: 'Stock reservado',
  STOCK_NO_DISPONIBLE: 'No hay stock suficiente',
  FIRMAR_COMPROBANTE: 'Se pidió firmar el comprobante',
  ENVIAR_COMPROBANTE: 'Se pidió enviar el comprobante al SRI',
  RESERVAR_STOCK: 'Se pidió reservar el stock',
  STOCK_CONFIRMAR: 'Se pidió confirmar la salida del stock',
  STOCK_LIBERAR: 'Se pidió liberar el stock reservado',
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
const NOMBRES_ESTADO_PASO: Readonly<Record<string, string>> = { RECIBIDO: 'recibido', ENVIADO: 'enviado', NOTA: 'nota' };

export function describirPaso(nombre: string, estado: string): string {
  return NOMBRES_PASO[nombre] ?? `${nombre} (${NOMBRES_ESTADO_PASO[estado] ?? estado})`;
}
