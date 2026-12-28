import { describe, expect, it } from 'vitest';
import { convertirAElementosCatalogo, obtenerTextoCatalogo } from './catalogo';

const FILAS = [
  { codigo: '01', clave: 'FACTURA', descripcion: 'Factura', activo: true },
  { codigo: '03', clave: 'LIQUIDACION_COMPRA', descripcion: 'Liquidación de compra', activo: false },
  { codigo: '04', clave: 'NOTA_CREDITO', descripcion: 'Nota de crédito' },
];

describe('convertirAElementosCatalogo', () => {
  it('deberia tomar valor y texto de las columnas indicadas y dejar fuera las filas inactivas', () => {
    expect(convertirAElementosCatalogo(FILAS, 'clave', 'descripcion')).toEqual([
      { valor: 'FACTURA', texto: 'Factura' },
      { valor: 'NOTA_CREDITO', texto: 'Nota de crédito' },
    ]);
  });

  it('deberia dejar fuera las filas que no traen la columna del valor', () => {
    expect(convertirAElementosCatalogo(FILAS, 'hex', 'descripcion')).toEqual([]);
  });
});

describe('obtenerTextoCatalogo', () => {
  const elementos = convertirAElementosCatalogo(FILAS, 'clave', 'descripcion');

  it('deberia dar el texto de un valor conocido', () => {
    expect(obtenerTextoCatalogo(elementos, 'NOTA_CREDITO')).toBe('Nota de crédito');
  });

  it('deberia mostrar tal cual un valor que el catalogo no trae', () => {
    expect(obtenerTextoCatalogo(elementos, 'RETENCION')).toBe('RETENCION');
  });
});
