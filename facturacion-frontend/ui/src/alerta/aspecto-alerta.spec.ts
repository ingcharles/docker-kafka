import { describe, expect, it } from 'vitest';
import { ICONOS } from '../icono/iconos';
import { ASPECTO_ALERTA } from './aspecto-alerta';

describe('ASPECTO_ALERTA', () => {
  it('deberia interrumpir solo con el error', () => {
    const queInterrumpen = Object.entries(ASPECTO_ALERTA).filter(([, aspecto]) => aspecto.rol === 'alert').map(([tipo]) => tipo);

    expect(queInterrumpen).toEqual(['error']);
  });

  it('deberia dar a cada nivel un icono propio del catalogo', () => {
    const iconos = Object.values(ASPECTO_ALERTA).map((aspecto) => aspecto.icono);

    expect(new Set(iconos).size).toBe(iconos.length);
    expect(iconos.every((icono) => icono in ICONOS)).toBe(true);
  });
});
