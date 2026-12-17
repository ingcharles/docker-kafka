import { describirEstadoCorreo, describirEstadoEnvio, describirPaso } from './nombres-historial';

describe('nombres-historial', () => {
  it('deberia traducir los eventos y comandos de la saga', () => {
    expect(describirPaso('ComprobanteCreado', 'RECEIVED')).toBe('Comprobante creado');
    expect(describirPaso('FirmarComprobante', 'SENT')).toBe('Se pidió firmar el comprobante');
    expect(describirPaso('MARCAR_AUTORIZADO', 'SENT')).toBe('Se registró el comprobante como autorizado');
    expect(describirPaso('ORQ-201', 'NOTA')).toBe('Reintento automático del proceso');
  });

  it('deberia mostrar un paso desconocido con su estado en español', () => {
    expect(describirPaso('PasoNuevo', 'SENT')).toBe('PasoNuevo (enviado)');
    expect(describirPaso('PasoNuevo', 'RECEIVED')).toBe('PasoNuevo (recibido)');
    expect(describirPaso('PasoNuevo', 'OTRO')).toBe('PasoNuevo (OTRO)');
  });

  it('deberia traducir los estados del envio al SRI', () => {
    expect(describirEstadoEnvio('RECIBIDO')).toBe('Recibido por el SRI');
    expect(describirEstadoEnvio('ERROR_CONSULTA')).toBe('Sin respuesta del SRI');
    expect(describirEstadoEnvio('NUEVO')).toBe('NUEVO');
  });

  it('deberia traducir los estados del correo', () => {
    expect(describirEstadoCorreo('ENVIADA')).toBe('enviado');
    expect(describirEstadoCorreo('FALLIDA')).toBe('fallido');
    expect(describirEstadoCorreo('OTRO')).toBe('OTRO');
  });
});
