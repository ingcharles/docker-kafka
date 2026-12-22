import { describe, expect, it } from 'vitest';
import {
  ERROR_CODIGO_MODULO, ERROR_CODIGO_OPCION, ERROR_ETIQUETA, ERROR_FORMA_OPCION, ERROR_ORDEN, ERROR_PERMISO_DEL_MODULO, ERROR_RUTA,
  validarModulo, validarOpcion,
} from './formularios';

describe('validarModulo', () => {
  const valido = { codigo: 'contabilidad', etiqueta: 'Contabilidad', orden: 90, icono: 'catalogo' };

  it('deberia aceptar un modulo bien formado', () => {
    expect(validarModulo(valido)).toEqual([]);
  });

  it('deberia rechazar un codigo con mayusculas o espacios, pero no al editar', () => {
    expect(validarModulo({ ...valido, codigo: 'Mal Codigo' })).toEqual([ERROR_CODIGO_MODULO]);
    expect(validarModulo({ ...valido, codigo: 'Mal Codigo' }, true)).toEqual([]);
  });

  it('deberia exigir etiqueta y un orden entero entre 0 y 9999', () => {
    expect(validarModulo({ ...valido, etiqueta: ' ' })).toEqual([ERROR_ETIQUETA]);
    expect(validarModulo({ ...valido, orden: -1 })).toEqual([ERROR_ORDEN]);
    expect(validarModulo({ ...valido, orden: 1.5 })).toEqual([ERROR_ORDEN]);
    expect(validarModulo({ ...valido, orden: 10000 })).toEqual([ERROR_ORDEN]);
  });
});

describe('validarOpcion', () => {
  const pantalla = { codigo: 'inventario.listado', padre: 'inventario', etiqueta: 'Listado', orden: 1, icono: '', modulo: 'inventario', ruta: 'listado/detalle', permiso: 'inventario:read' };
  const carpeta = { ...pantalla, codigo: 'inventario', padre: '', modulo: '', ruta: '', permiso: '' };

  it('deberia aceptar una pantalla con ruta de varios niveles y permiso de su modulo, y una carpeta sin modulo ni ruta', () => {
    expect(validarOpcion(pantalla)).toEqual([]);
    expect(validarOpcion(carpeta)).toEqual([]);
  });

  it('deberia rechazar un codigo mal formado, pero no al editar', () => {
    expect(validarOpcion({ ...pantalla, codigo: 'Mal Codigo' })).toEqual([ERROR_CODIGO_OPCION]);
    expect(validarOpcion({ ...pantalla, codigo: 'Mal Codigo' }, true)).toEqual([]);
  });

  it('deberia rechazar una ruta mal formada', () => {
    expect(validarOpcion({ ...pantalla, ruta: '/malo' })).toEqual([ERROR_RUTA]);
  });

  it('deberia rechazar un permiso de otro modulo', () => {
    expect(validarOpcion({ ...pantalla, modulo: 'contabilidad' })).toEqual([ERROR_PERMISO_DEL_MODULO]);
  });

  it('deberia rechazar una opcion con solo algunos de modulo, ruta y permiso', () => {
    expect(validarOpcion({ ...pantalla, ruta: '' })).toEqual([ERROR_FORMA_OPCION]);
    expect(validarOpcion({ ...carpeta, modulo: 'inventario' })).toEqual([ERROR_FORMA_OPCION]);
  });
});
