// Lo que pasó con un comprobante después de emitirlo, según cada servicio: la saga (orquestador), el envío al SRI
// (sri-conector) y el correo (notificación). Se junta en una sola línea de tiempo ordenada por fecha.

export interface PasoSaga {
  readonly stepName: string;
  readonly status: string;
  readonly createdAt: string;
}

export interface Saga {
  readonly state: string;
  readonly failureReason: string | null;
  readonly reintentos: number;
  readonly steps: readonly PasoSaga[];
}

export interface EnvioSri {
  readonly estado: string;
  readonly mensajesRecepcion: string | null;
  readonly intentosAutorizacion: number;
  readonly ultimaConsultaEn: string | null;
  readonly numeroAutorizacion: string | null;
  readonly fechaAutorizacion: string | null;
  readonly motivoRechazo: string | null;
  readonly creadoEn: string;
}

export interface Notificacion {
  readonly destinatario: string;
  readonly estado: string;
  readonly motivoError: string | null;
  readonly enviadoEn: string | null;
}

/** Lo que se sabe de cada servicio; null si ese servicio todavía no lo tiene (o nunca lo tendrá). */
export interface Historial {
  readonly saga: Saga | null;
  readonly envio: EnvioSri | null;
  readonly notificacion: Notificacion | null;
}

export type OrigenEvento = 'proceso' | 'sri' | 'correo';

export interface EventoHistorial {
  readonly fecha: string;
  readonly origen: OrigenEvento;
  readonly texto: string;
}

const NOMBRES_ORIGEN: Readonly<Record<OrigenEvento, string>> = { proceso: 'Proceso', sri: 'SRI', correo: 'Correo' };

/** Solo un envío que agotó las consultas de autorización se puede reabrir (sri-conector responde 409 en otro caso). */
export const ESTADO_ENVIO_ERROR_CONSULTA = 'ERROR_CONSULTA';

export function obtenerNombreOrigen(origen: OrigenEvento): string {
  return NOMBRES_ORIGEN[origen];
}

export function puedeReabrirConsulta(envio: EnvioSri | null): boolean {
  return envio?.estado === ESTADO_ENVIO_ERROR_CONSULTA;
}

function describirEnvio(envio: EnvioSri): EventoHistorial[] {
  const eventos: EventoHistorial[] = [
    { fecha: envio.creadoEn, origen: 'sri', texto: `Enviado a Recepción${envio.mensajesRecepcion ? `: ${envio.mensajesRecepcion}` : ''}` },
  ];
  if (envio.fechaAutorizacion) {
    eventos.push({ fecha: envio.fechaAutorizacion, origen: 'sri', texto: `Autorizado (${envio.numeroAutorizacion ?? 'sin número'})` });
  } else if (envio.ultimaConsultaEn) {
    const detalle = envio.motivoRechazo ? `: ${envio.motivoRechazo}` : '';
    eventos.push({
      fecha: envio.ultimaConsultaEn,
      origen: 'sri',
      texto: `${envio.estado} tras ${envio.intentosAutorizacion} consultas de autorización${detalle}`,
    });
  }
  return eventos;
}

function describirNotificacion(notificacion: Notificacion): EventoHistorial[] {
  if (!notificacion.enviadoEn) {
    return [];
  }
  const detalle = notificacion.motivoError ? `: ${notificacion.motivoError}` : '';
  return [{ fecha: notificacion.enviadoEn, origen: 'correo', texto: `${notificacion.estado} a ${notificacion.destinatario}${detalle}` }];
}

/** Línea de tiempo de los tres servicios, de lo más antiguo a lo más reciente. */
export function armarLineaDeTiempo(historial: Historial): EventoHistorial[] {
  const pasos: EventoHistorial[] = (historial.saga?.steps ?? []).map((paso) => ({
    fecha: paso.createdAt,
    origen: 'proceso',
    texto: `${paso.stepName}: ${paso.status}`,
  }));
  const eventos = [
    ...pasos,
    ...(historial.envio ? describirEnvio(historial.envio) : []),
    ...(historial.notificacion ? describirNotificacion(historial.notificacion) : []),
  ];
  return eventos.sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha)); // con o sin fracción de segundo
}
