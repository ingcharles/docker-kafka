import { describe, expect, it } from 'vitest';
import { describirPaso } from './nombres-saga';

const NOMBRES = {
  pasos: [{ valor: 'COMPROBANTE_CREADO', texto: 'Comprobante creado' }],
  estados: [{ valor: 'ENVIADO', texto: 'enviado' }],
};

describe('describirPaso', () => {
  it('deberia usar el nombre del catalogo', () => {
    expect(describirPaso('COMPROBANTE_CREADO', 'RECIBIDO', NOMBRES)).toBe('Comprobante creado');
  });

  it('deberia mostrar el codigo y el estado de un paso que el catalogo no trae', () => {
    expect(describirPaso('PasoNuevo', 'ENVIADO', NOMBRES)).toBe('PasoNuevo (enviado)');
    expect(describirPaso('PasoNuevo', 'OTRO', NOMBRES)).toBe('PasoNuevo (OTRO)');
  });
});
