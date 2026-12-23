import { ERROR_CANTIDAD_INICIAL, ERROR_CODIGO_PRINCIPAL, ERROR_COSTO_INICIAL, ERROR_DESCRIPCION, ERROR_ICE, ERROR_IRBPNR, ERROR_IVA, ERROR_PRECIO, ERROR_STOCK_MINIMO, esProducto, obtenerNombreTipoItem, tieneStockBajo, validarCambiosItem, validarItem } from './item';
import type { DatosItem } from './interfaces/datos-item';

const VALIDO: DatosItem = {
  tipo: 'PRODUCTO', codigoPrincipal: 'P-001', codigoAuxiliar: '', descripcion: 'Teclado', precioUnitario: 25.5, unidadMedida: 'UNIDAD',
  categoriaId: null, stockMinimo: 2, activo: true, codigoPorcentajeIva: '4', codigoIce: '', codigoIrbpnr: '', bodegaId: '', cantidadInicial: 10,
  costoInicial: 18,
};

describe('item', () => {
  it('deberia aceptar un producto completo', () => {
    expect(validarItem(VALIDO)).toEqual([]);
  });

  it('deberia exigir codigo, descripcion, precio y tarifa de IVA', () => {
    const errores = validarItem({ ...VALIDO, codigoPrincipal: ' ', descripcion: '', precioUnitario: 0, codigoPorcentajeIva: '' });
    expect(errores).toEqual([ERROR_CODIGO_PRINCIPAL, ERROR_DESCRIPCION, ERROR_PRECIO, ERROR_IVA]);
    expect(validarCambiosItem({ ...VALIDO, precioUnitario: null })).toEqual([ERROR_PRECIO]);
  });

  it('deberia validar los codigos de ICE e IRBPNR solo si se escriben', () => {
    expect(validarItem({ ...VALIDO, codigoIce: '3011', codigoIrbpnr: '5001' })).toEqual([]);
    expect(validarItem({ ...VALIDO, codigoIce: '30', codigoIrbpnr: 'abc' })).toEqual([ERROR_ICE, ERROR_IRBPNR]);
  });

  it('deberia rechazar stock y cantidades negativas', () => {
    expect(validarItem({ ...VALIDO, stockMinimo: -1 })).toEqual([ERROR_STOCK_MINIMO]);
    expect(validarItem({ ...VALIDO, cantidadInicial: -3 })).toEqual([ERROR_CANTIDAD_INICIAL]);
  });

  it('deberia pedir el costo cuando un producto empieza con existencias', () => {
    expect(validarItem({ ...VALIDO, costoInicial: null })).toEqual([ERROR_COSTO_INICIAL]);
    expect(validarItem({ ...VALIDO, costoInicial: 0 })).toEqual([ERROR_COSTO_INICIAL]);
    expect(validarItem({ ...VALIDO, cantidadInicial: 0, costoInicial: null })).toEqual([]);
    expect(validarItem({ ...VALIDO, tipo: 'SERVICIO', costoInicial: null })).toEqual([]);
  });

  it('deberia detectar stock bajo solo en productos con minimo', () => {
    expect(tieneStockBajo({ tipo: 'PRODUCTO', cantidadDisponible: 2, stockMinimo: 2 })).toBe(true);
    expect(tieneStockBajo({ tipo: 'PRODUCTO', cantidadDisponible: 3, stockMinimo: 2 })).toBe(false);
    expect(tieneStockBajo({ tipo: 'PRODUCTO', cantidadDisponible: 0, stockMinimo: 0 })).toBe(false);
    expect(tieneStockBajo({ tipo: 'SERVICIO', cantidadDisponible: 0, stockMinimo: 5 })).toBe(false);
  });

  it('deberia nombrar los tipos', () => {
    expect(esProducto({ tipo: 'SERVICIO' })).toBe(false);
    expect(obtenerNombreTipoItem('PRODUCTO')).toBe('Producto');
    expect(obtenerNombreTipoItem('SERVICIO')).toBe('Servicio');
  });
});
