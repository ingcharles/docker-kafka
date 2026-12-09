import { describe, expect, it } from 'vitest';
import {
  ERROR_ALCANCE_CODIGO, ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO, ERROR_CODIGO_MODULO, ERROR_CORREO, ERROR_ETIQUETA, ERROR_ORDEN, ERROR_PERMISO, ERROR_PERMISO_DEL_MODULO, ERROR_ROL, ERROR_RUC, ERROR_RUTA,
  validarAcceso, validarModulo, validarNuevoMiembro, validarOpcion, validarPermiso, validarRuc,
} from './formularios';

describe('validarRuc', () => {
  it('deberia aceptar 13 digitos y rechazar lo demas', () => {
    expect(validarRuc('1722039953001')).toEqual([]);
    expect(validarRuc(' 1722039953001 ')).toEqual([]);
    expect(validarRuc('123')).toEqual([ERROR_RUC]);
    expect(validarRuc('17220399530ab')).toEqual([ERROR_RUC]);
  });
});

describe('validarNuevoMiembro', () => {
  it('deberia aceptar un correo y un rol de empresa', () => {
    expect(validarNuevoMiembro({ email: 'ana@example.com', rol: 'OPERADOR' })).toEqual([]);
  });

  it('deberia rechazar un correo sin arroba y un rol que no se puede dar', () => {
    expect(validarNuevoMiembro({ email: 'ana', rol: 'USUARIO' })).toEqual([ERROR_CORREO, ERROR_ROL]);
  });
});

describe('validarPermiso', () => {
  it('deberia exigir un permiso', () => {
    expect(validarPermiso('  ')).toEqual([ERROR_PERMISO]);
    expect(validarPermiso('inventario:write')).toEqual([]);
  });
});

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
  const valida = { ruta: 'listado/detalle', etiqueta: 'Listado', orden: 1, permiso: 'inventario:read', icono: '' };

  it('deberia aceptar una pantalla con ruta de varios niveles y permiso de su modulo', () => {
    expect(validarOpcion('inventario', valida)).toEqual([]);
  });

  it('deberia rechazar una ruta mal formada, pero no al editar', () => {
    expect(validarOpcion('inventario', { ...valida, ruta: '/malo' })).toEqual([ERROR_RUTA]);
    expect(validarOpcion('inventario', { ...valida, ruta: '/malo' }, true)).toEqual([]);
  });

  it('deberia rechazar un permiso de otro modulo', () => {
    expect(validarOpcion('contabilidad', valida)).toEqual([ERROR_PERMISO_DEL_MODULO]);
  });
});

describe('validarAcceso', () => {
  it('deberia aceptar un rol sin restriccion, con un establecimiento o con establecimiento y punto', () => {
    expect(validarAcceso('OPERADOR', { establecimiento: '', puntoEmision: '' })).toEqual([]);
    expect(validarAcceso('OPERADOR', { establecimiento: '001', puntoEmision: '' })).toEqual([]);
    expect(validarAcceso('LECTURA', { establecimiento: '001', puntoEmision: '002' })).toEqual([]);
  });

  it('deberia rechazar un rol desconocido', () => {
    expect(validarAcceso('DUENO', { establecimiento: '', puntoEmision: '' })).toEqual([ERROR_ROL]);
  });

  it('deberia exigir codigos de 3 digitos', () => {
    expect(validarAcceso('ADMIN', { establecimiento: '1', puntoEmision: '' })).toEqual([ERROR_ALCANCE_CODIGO]);
    expect(validarAcceso('ADMIN', { establecimiento: '001', puntoEmision: 'ab' })).toEqual([ERROR_ALCANCE_CODIGO]);
  });

  it('deberia exigir el establecimiento cuando se acota un punto de emision', () => {
    expect(validarAcceso('ADMIN', { establecimiento: '', puntoEmision: '002' })).toEqual([ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO]);
  });
});
