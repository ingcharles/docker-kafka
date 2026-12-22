import { describirEstadoCorreo, describirEstadoEnvio } from './nombres-historial';

describe('nombres-historial', () => {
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
