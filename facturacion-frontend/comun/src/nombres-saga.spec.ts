import { describirPaso } from './nombres-saga';

describe('nombres-saga', () => {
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
});
