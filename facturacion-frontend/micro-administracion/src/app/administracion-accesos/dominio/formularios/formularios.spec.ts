import { describe, expect, it } from 'vitest';
import {
  ERROR_ALCANCE_CODIGO, ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO, ERROR_CORREO, ERROR_PERMISO, ERROR_ROL, ERROR_RUC, 
  validarAcceso, validarNuevoMiembro, validarPermiso, validarRuc,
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
    expect(validarNuevoMiembro({ email: 'ana@example.com', nombres: '', apellidos: '', rol: 'OPERADOR', alcance: { establecimiento: '', puntoEmision: '' } })).toEqual([]);
    expect(validarNuevoMiembro({ email: 'ana@example.com', nombres: '', apellidos: '', rol: 'OPERADOR', alcance: { establecimiento: '001', puntoEmision: '002' } })).toEqual([]);
  });

  it('deberia rechazar un correo sin arroba y un rol vacío', () => {
    expect(validarNuevoMiembro({ email: 'ana', nombres: '', apellidos: '', rol: '', alcance: { establecimiento: '', puntoEmision: '' } })).toEqual([ERROR_CORREO, ERROR_ROL]);
  });

  it('deberia rechazar un punto de emisión sin su establecimiento', () => {
    expect(validarNuevoMiembro({ email: 'ana@example.com', nombres: '', apellidos: '', rol: 'OPERADOR', alcance: { establecimiento: '', puntoEmision: '001' } })).toEqual([ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO]);
  });
});

describe('validarPermiso', () => {
  it('deberia exigir un permiso', () => {
    expect(validarPermiso('  ')).toEqual([ERROR_PERMISO]);
    expect(validarPermiso('inventario:write')).toEqual([]);
  });
});

describe('validarAcceso', () => {
  it('deberia aceptar un rol sin restriccion, con un establecimiento o con establecimiento y punto', () => {
    expect(validarAcceso('OPERADOR', { establecimiento: '', puntoEmision: '' })).toEqual([]);
    expect(validarAcceso('OPERADOR', { establecimiento: '001', puntoEmision: '' })).toEqual([]);
    expect(validarAcceso('LECTURA', { establecimiento: '001', puntoEmision: '002' })).toEqual([]);
  });

  it('deberia exigir un rol', () => {
    expect(validarAcceso('', { establecimiento: '', puntoEmision: '' })).toEqual([ERROR_ROL]);
  });

  it('deberia exigir codigos de 3 digitos', () => {
    expect(validarAcceso('ADMIN', { establecimiento: '1', puntoEmision: '' })).toEqual([ERROR_ALCANCE_CODIGO]);
    expect(validarAcceso('ADMIN', { establecimiento: '001', puntoEmision: 'ab' })).toEqual([ERROR_ALCANCE_CODIGO]);
  });

  it('deberia exigir el establecimiento cuando se acota un punto de emision', () => {
    expect(validarAcceso('ADMIN', { establecimiento: '', puntoEmision: '002' })).toEqual([ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO]);
  });
});
