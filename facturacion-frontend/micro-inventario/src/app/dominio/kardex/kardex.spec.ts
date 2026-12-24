import {
  ERROR_BODEGA_DESTINO, ERROR_BODEGA_ORIGEN, ERROR_CANTIDAD, ERROR_COSTO, ERROR_MISMA_BODEGA, ERROR_MOTIVO, TIPOS_MOVIMIENTO,
  validarAjuste, validarEntrada, validarTraspaso,
} from './kardex';

describe('kardex', () => {
  it('deberia exigir cantidad y costo en una entrada', () => {
    expect(validarEntrada({ cantidad: 5, costoUnitario: 2.5, bodegaId: '', referenciaDocumento: '', motivo: '' })).toEqual([]);
    expect(validarEntrada({ cantidad: 0, costoUnitario: null, bodegaId: '', referenciaDocumento: '', motivo: '' })).toEqual([ERROR_CANTIDAD, ERROR_COSTO]);
  });

  it('deberia exigir cantidad y motivo en un ajuste', () => {
    expect(validarAjuste({ bodegaId: '', cantidad: 1, positivo: false, motivo: 'Merma' })).toEqual([]);
    expect(validarAjuste({ bodegaId: '', cantidad: null, positivo: true, motivo: ' ' })).toEqual([ERROR_CANTIDAD, ERROR_MOTIVO]);
  });

  it('deberia conocer los seis tipos de movimiento', () => {
    expect(TIPOS_MOVIMIENTO).toHaveLength(6);
  });
});

describe('traspaso', () => {
  const DATOS = { bodegaOrigenId: 'a', bodegaDestinoId: 'b', cantidad: 2, motivo: '' };

  it('deberia aceptar un traspaso entre dos bodegas distintas', () => {
    expect(validarTraspaso(DATOS)).toEqual([]);
  });

  it('deberia exigir origen, destino y cantidad', () => {
    expect(validarTraspaso({ ...DATOS, bodegaOrigenId: '', bodegaDestinoId: '', cantidad: null })).toEqual([
      ERROR_BODEGA_ORIGEN,
      ERROR_BODEGA_DESTINO,
      ERROR_CANTIDAD,
    ]);
  });

  it('deberia rechazar el mismo origen y destino', () => {
    expect(validarTraspaso({ ...DATOS, bodegaDestinoId: 'a' })).toEqual([ERROR_MISMA_BODEGA]);
  });
});
