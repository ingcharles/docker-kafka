import { describe, expect, it } from 'vitest';
import { TEXTO_SIN_RESTRICCION, describirAlcance, obtenerAlcance } from './accesos';

describe('obtenerAlcance', () => {
  it('deberia convertir lo que no viene en cadena vacia', () => {
    expect(obtenerAlcance({})).toEqual({ establecimiento: '', puntoEmision: '' });
    expect(obtenerAlcance({ establecimiento: null, puntoEmision: null })).toEqual({ establecimiento: '', puntoEmision: '' });
    expect(obtenerAlcance({ establecimiento: '001', puntoEmision: '002' })).toEqual({ establecimiento: '001', puntoEmision: '002' });
  });
});

describe('describirAlcance', () => {
  it('deberia decir todos los establecimientos cuando no hay restriccion', () => {
    expect(describirAlcance({})).toBe(TEXTO_SIN_RESTRICCION);
  });

  it('deberia nombrar el establecimiento y el punto cuando los hay', () => {
    expect(describirAlcance({ establecimiento: '001', puntoEmision: null })).toBe('Establecimiento 001');
    expect(describirAlcance({ establecimiento: '001', puntoEmision: '002' })).toBe('Establecimiento 001 · punto 002');
  });
});
