import { describe, expect, it } from 'vitest';
import { armarCuerpo, armarValoresIniciales, buscarFaltantes, describirNombre, describirValor, esColumnaNumerica, esColumnaObligatoria, extraerClaves } from './catalogos';
import type { ColumnaCatalogo } from './interfaces/columna-catalogo';

const CODIGO: ColumnaCatalogo = { nombre: 'codigo', tipo: 'TEXTO', clave: true, requerido: true, maxLong: 2, valorPorDefecto: null };
const DESCRIPCION: ColumnaCatalogo = { nombre: 'descripcion', tipo: 'TEXTO', clave: false, requerido: true, maxLong: 300, valorPorDefecto: null };
const ACTIVO: ColumnaCatalogo = { nombre: 'activo', tipo: 'BOOLEANO', clave: false, requerido: false, maxLong: 0, valorPorDefecto: 'true' };
const COLUMNAS = [CODIGO, DESCRIPCION, ACTIVO];

describe('catalogos', () => {
  it('deberia alinear a la derecha solo los decimales que no apuntan a otro catalogo', () => {
    const precio: ColumnaCatalogo = { ...DESCRIPCION, nombre: 'precio', tipo: 'DECIMAL' };

    expect(esColumnaNumerica(precio)).toBe(true);
    expect(esColumnaNumerica({ ...precio, referencia: { catalogo: 'tarifa-impuesto' } as ColumnaCatalogo['referencia'] })).toBe(false);
    expect(esColumnaNumerica(DESCRIPCION)).toBe(false);
  });

  it('deberia exigir las columnas requeridas o clave que no tienen valor por defecto', () => {
    expect(esColumnaObligatoria(CODIGO)).toBe(true);
    expect(esColumnaObligatoria(DESCRIPCION)).toBe(true);
    expect(esColumnaObligatoria(ACTIVO)).toBe(false);
    expect(esColumnaObligatoria({ ...DESCRIPCION, requerido: false })).toBe(false);
  });

  it('deberia describir el nombre de una columna con su tilde y mayuscula inicial', () => {
    expect(describirNombre('descripcion')).toBe('Descripción');
    expect(describirNombre('vigente_desde')).toBe('Vigente desde');
    expect(describirNombre('impuesto_retencion')).toBe('Impuesto retención');
  });

  it('deberia mostrar Si o No en una columna booleana y vacio cuando no hay valor', () => {
    expect(describirValor(ACTIVO, true)).toBe('Sí');
    expect(describirValor(ACTIVO, false)).toBe('No');
    expect(describirValor(DESCRIPCION, null)).toBe('');
  });

  it('deberia armar los valores iniciales con los por defecto al crear y los de la fila al editar', () => {
    expect(armarValoresIniciales(COLUMNAS, null)).toEqual({ codigo: '', descripcion: '', activo: 'true' });
    expect(armarValoresIniciales(COLUMNAS, { codigo: '01', descripcion: 'Crédito', activo: false })).toEqual({
      codigo: '01',
      descripcion: 'Crédito',
      activo: 'false',
    });
  });

  it('deberia omitir los vacios y convertir los booleanos al armar el cuerpo', () => {
    expect(armarCuerpo(COLUMNAS, { codigo: ' 15 ', descripcion: '', activo: 'false' })).toEqual({ codigo: '15', activo: false });
  });

  it('deberia listar las columnas obligatorias vacias sin contar las que tienen valor por defecto', () => {
    expect(buscarFaltantes(COLUMNAS, { codigo: '', descripcion: 'x', activo: '' })).toEqual(['codigo']);
    expect(buscarFaltantes(COLUMNAS, { codigo: '01', descripcion: 'x', activo: '' })).toEqual([]);
  });

  it('deberia extraer solo las columnas clave de una fila', () => {
    expect(extraerClaves(COLUMNAS, { codigo: '01', descripcion: 'x', activo: true })).toEqual({ codigo: '01' });
  });
});
