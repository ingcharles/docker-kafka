import { describe, expect, it } from 'vitest';
import { COLUMNAS_MAXIMAS, COLUMNAS_MINIMAS, normalizarColumnas } from './columnas';

describe('normalizarColumnas', () => {
  it('deberia aceptar un numero o un texto numerico', () => {
    expect(normalizarColumnas(4)).toBe(4);
    expect(normalizarColumnas('12')).toBe(12);
  });

  it('deberia dejar el ancho por defecto si no hay valor o no es numerico', () => {
    expect(normalizarColumnas(undefined)).toBeUndefined();
    expect(normalizarColumnas(null)).toBeUndefined();
    expect(normalizarColumnas('')).toBeUndefined();
    expect(normalizarColumnas('ancho')).toBeUndefined();
  });

  it('deberia mantener el valor dentro de la rejilla de 12 columnas', () => {
    expect(normalizarColumnas(0)).toBe(COLUMNAS_MINIMAS);
    expect(normalizarColumnas(40)).toBe(COLUMNAS_MAXIMAS);
    expect(normalizarColumnas(3.9)).toBe(3);
  });
});
