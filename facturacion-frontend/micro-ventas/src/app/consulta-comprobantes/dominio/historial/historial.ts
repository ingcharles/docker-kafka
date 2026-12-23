import type { EnvioSri } from './interfaces/envio-sri';
import type { Notificacion } from './interfaces/notificacion';
import type { Historial } from './interfaces/historial';
import type { OrigenEvento } from './tipos/origen-evento';
import type { EventoHistorial } from './interfaces/evento-historial';
import { describirPaso } from '@facturacion-frontend/comun';
import { describirEstadoCorreo, describirEstadoEnvio } from './nombres-historial';
// Lo que pasó con un comprobante después de emitirlo, según cada servicio: la saga (orquestador), el envío al SRI
// (sri-conector) y el correo (notificación). Se junta en una sola línea de tiempo ordenada por fecha.

const NOMBRES_ORIGEN: Readonly<Record<OrigenEvento, string>> = { proceso: 'Proceso', sri: 'SRI', correo: 'Correo' };

/** Solo un envío que agotó las consultas de autorización se puede reabrir (sri-conector responde 409 en otro caso). */
export const ESTADO_ENVIO_ERROR_CONSULTA = 'ERROR_CONSULTA';

export function obtenerNombreOrigen(origen: OrigenEvento): string {
  return NOMBRES_ORIGEN[origen];
}

export function puedeReabrirConsulta(envio: EnvioSri | null): boolean {
  return envio?.estado === ESTADO_ENVIO_ERROR_CONSULTA;
}

function obtenerMasReciente(a: string, b: string): string {
  return Date.parse(a) >= Date.parse(b) ? a : b;
}

function describirEnvio(envio: EnvioSri): EventoHistorial[] {
  const eventos: EventoHistorial[] = [
    { fecha: envio.creadoEn, origen: 'sri', texto: `Enviado a Recepción${envio.mensajesRecepcion ? `: ${envio.mensajesRecepcion}` : ''}` },
  ];
  if (envio.fechaAutorizacion) {
    // La hora de autorización la pone el SRI (a veces sin fracción de segundo o con otro reloj): no puede ser anterior al envío.
    eventos.push({ fecha: obtenerMasReciente(envio.fechaAutorizacion, envio.creadoEn), origen: 'sri', texto: `Autorizado (${envio.numeroAutorizacion ?? 'sin número'})` });
  } else if (envio.ultimaConsultaEn) {
    const detalle = envio.motivoRechazo ? `: ${envio.motivoRechazo}` : '';
    eventos.push({
      fecha: envio.ultimaConsultaEn,
      origen: 'sri',
      texto: `${describirEstadoEnvio(envio.estado)} tras ${envio.intentosAutorizacion} consultas de autorización${detalle}`,
    });
  }
  return eventos;
}

function describirNotificacion(notificacion: Notificacion): EventoHistorial[] {
  if (!notificacion.enviadoEn) {
    return [];
  }
  const detalle = notificacion.motivoError ? `: ${notificacion.motivoError}` : '';
  return [{ fecha: notificacion.enviadoEn, origen: 'correo', texto: `Correo ${describirEstadoCorreo(notificacion.estado)} a ${notificacion.destinatario}${detalle}` }];
}

/** Línea de tiempo de los tres servicios, de lo más antiguo a lo más reciente. */
export function armarLineaDeTiempo(historial: Historial): EventoHistorial[] {
  const pasos: EventoHistorial[] = (historial.saga?.steps ?? []).map((paso) => ({
    fecha: paso.createdAt,
    origen: 'proceso',
    texto: describirPaso(paso.stepName, paso.status),
  }));
  const eventos = [
    ...pasos,
    ...(historial.envio ? describirEnvio(historial.envio) : []),
    ...(historial.notificacion ? describirNotificacion(historial.notificacion) : []),
  ];
  return eventos.sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha)); // con o sin fracción de segundo
}
