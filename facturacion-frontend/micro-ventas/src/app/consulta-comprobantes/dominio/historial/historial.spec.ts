import { armarLineaDeTiempo, obtenerNombreOrigen, puedeReabrirConsulta } from './historial';
import type { EnvioSri } from './interfaces/envio-sri';

const ENVIO: EnvioSri = {
  estado: 'AUTORIZADO', mensajesRecepcion: null, intentosAutorizacion: 1, ultimaConsultaEn: '2026-12-08T10:00:05Z',
  numeroAutorizacion: '0812202601', fechaAutorizacion: '2026-12-08T10:00:04.5Z', motivoRechazo: null, creadoEn: '2026-12-08T10:00:02Z',
};

describe('historial', () => {
  it('deberia juntar los tres servicios en orden de fecha, con o sin fraccion de segundo', () => {
    const eventos = armarLineaDeTiempo({
      saga: { state: 'NOTIFICADO', failureReason: null, reintentos: 0, steps: [{ stepName: 'ComprobanteCreado', status: 'RECEIVED', createdAt: '2026-12-08T10:00:01Z' }] },
      envio: ENVIO,
      notificacion: { destinatario: 'ana@example.com', estado: 'ENVIADA', motivoError: null, enviadoEn: '2026-12-08T10:00:04Z' },
    });
    expect(eventos.map((evento) => evento.origen)).toEqual(['proceso', 'sri', 'correo', 'sri']);
    expect(eventos[0].texto).toBe('Comprobante creado');
    expect(eventos[2].texto).toBe('Correo enviado a ana@example.com');
    expect(eventos[3].texto).toBe('Autorizado (0812202601)');
    expect(obtenerNombreOrigen('sri')).toBe('SRI');
  });

  it('deberia describir un envio sin autorizar y un correo fallido', () => {
    const eventos = armarLineaDeTiempo({
      saga: null,
      envio: { ...ENVIO, estado: 'ERROR_CONSULTA', fechaAutorizacion: null, numeroAutorizacion: null, intentosAutorizacion: 5, motivoRechazo: 'Sin respuesta', mensajesRecepcion: 'RECIBIDA' },
      notificacion: { destinatario: 'ana@example.com', estado: 'FALLIDA', motivoError: 'Buzón lleno', enviadoEn: null },
    });
    expect(eventos.map((evento) => evento.texto)).toEqual([
      'Enviado a Recepción: RECIBIDA',
      'Sin respuesta del SRI tras 5 consultas de autorización: Sin respuesta',
    ]);
  });

  it('deberia permitir reabrir la consulta solo con ERROR_CONSULTA', () => {
    expect(puedeReabrirConsulta({ ...ENVIO, estado: 'ERROR_CONSULTA' })).toBe(true);
    expect(puedeReabrirConsulta(ENVIO)).toBe(false);
    expect(puedeReabrirConsulta(null)).toBe(false);
    expect(armarLineaDeTiempo({ saga: null, envio: null, notificacion: null })).toEqual([]);
  });
});
