import { describe, expect, it } from 'vitest';
import { obtenerNombreTipoComprobante, TIPOS_COMPROBANTE } from './tipo-comprobante';

describe('obtenerNombreTipoComprobante', () => {
  it('deberia dar un nombre legible, en minusculas salvo la inicial, a cada tipo', () => {
    for (const tipo of TIPOS_COMPROBANTE) {
      const nombre = obtenerNombreTipoComprobante(tipo);
      expect(nombre).not.toBe(tipo);
      expect(nombre.charAt(0)).toBe(nombre.charAt(0).toUpperCase());
      expect(nombre.slice(1)).toBe(nombre.slice(1).toLowerCase());
    }
    expect(obtenerNombreTipoComprobante('NOTA_CREDITO')).toBe('Nota de crédito');
  });

  it('deberia mostrar tal cual un codigo desconocido', () => {
    expect(obtenerNombreTipoComprobante('OTRO')).toBe('OTRO');
  });
});
