// Nombres en español de lo que cada servicio registra en el historial de un comprobante. El backend guarda los nombres
// internos de la saga (COMPROBANTE_CREADO, MARCAR_AUTORIZADO, RECIBIDO...) y las enumeraciones del envío y del correo;
// aquí se traducen para la persona. Lo que no se conoce se muestra tal cual, para no esconder un paso nuevo del backend.

/** Estados del envío al SRI (EstadoEnvioSri del sri-conector). */
const NOMBRES_ESTADO_ENVIO: Readonly<Record<string, string>> = {
  PENDIENTE_ENVIO: 'Pendiente de envío',
  RECHAZADO_RECEPCION: 'Devuelto en recepción',
  RECIBIDO: 'Recibido por el SRI',
  AUTORIZADO: 'Autorizado',
  NO_AUTORIZADO: 'No autorizado',
  ERROR_CONSULTA: 'Sin respuesta del SRI',
};

/** Estados del correo (EstadoNotificacion de notificación). */
const NOMBRES_ESTADO_CORREO: Readonly<Record<string, string>> = { ENVIADA: 'enviado', FALLIDA: 'fallido' };

export function describirEstadoEnvio(estado: string): string {
  return NOMBRES_ESTADO_ENVIO[estado] ?? estado;
}

export function describirEstadoCorreo(estado: string): string {
  return NOMBRES_ESTADO_CORREO[estado] ?? estado;
}
