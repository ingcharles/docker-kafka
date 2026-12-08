import { ERROR_CANTIDAD, ERROR_COSTO, ERROR_MOTIVO, TIPOS_MOVIMIENTO, obtenerNombreMovimiento, validarAjuste, validarEntrada } from './kardex';

describe('kardex', () => {
  it('deberia exigir cantidad y costo en una entrada', () => {
    expect(validarEntrada({ cantidad: 5, costoUnitario: 2.5, referenciaDocumento: '', motivo: '' })).toEqual([]);
    expect(validarEntrada({ cantidad: 0, costoUnitario: null, referenciaDocumento: '', motivo: '' })).toEqual([ERROR_CANTIDAD, ERROR_COSTO]);
  });

  it('deberia exigir cantidad y motivo en un ajuste', () => {
    expect(validarAjuste({ cantidad: 1, positivo: false, motivo: 'Merma' })).toEqual([]);
    expect(validarAjuste({ cantidad: null, positivo: true, motivo: ' ' })).toEqual([ERROR_CANTIDAD, ERROR_MOTIVO]);
  });

  it('deberia nombrar cada tipo de movimiento', () => {
    expect(TIPOS_MOVIMIENTO.map(obtenerNombreMovimiento)).toEqual(['Entrada', 'Salida', 'Ajuste (suma)', 'Ajuste (resta)']);
  });
});
