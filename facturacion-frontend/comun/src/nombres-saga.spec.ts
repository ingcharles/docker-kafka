import { describe, expect, it } from 'vitest';
import { describirPaso } from './nombres-saga';

describe('nombres-saga', () => {
  it('deberia traducir los eventos y comandos de la saga', () => {
    expect(describirPaso('COMPROBANTE_CREADO', 'RECIBIDO')).toBe('Comprobante creado');
    expect(describirPaso('FIRMAR_COMPROBANTE', 'ENVIADO')).toBe('Se pidió firmar el comprobante');
    expect(describirPaso('MARCAR_AUTORIZADO', 'ENVIADO')).toBe('Se registró el comprobante como autorizado');
    expect(describirPaso('ORQ-201', 'NOTA')).toBe('Reintento automático del proceso');
  });

  it('deberia mostrar un paso desconocido con su estado en español', () => {
    expect(describirPaso('PasoNuevo', 'ENVIADO')).toBe('PasoNuevo (enviado)');
    expect(describirPaso('PasoNuevo', 'RECIBIDO')).toBe('PasoNuevo (recibido)');
    expect(describirPaso('PasoNuevo', 'OTRO')).toBe('PasoNuevo (OTRO)');
  });
});
