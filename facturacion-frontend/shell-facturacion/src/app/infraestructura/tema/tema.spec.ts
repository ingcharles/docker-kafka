import { describe, expect, it } from 'vitest';
import { aplicarClaseColor } from './tema';

describe('aplicarClaseColor', () => {
  it('deberia poner una sola clase de color y quitarla sin codigo', () => {
    const clases = document.documentElement.classList;

    aplicarClaseColor('VERDE');
    aplicarClaseColor('AZUL');
    expect([...clases]).toEqual(['color-azul']);

    aplicarClaseColor(null);
    expect(clases.length).toBe(0);

    aplicarClaseColor('no valido');
    expect(clases.length).toBe(0);
  });
});
