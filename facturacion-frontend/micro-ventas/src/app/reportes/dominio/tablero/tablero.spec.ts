import { describe, expect, it } from 'vitest';
import { calcularPeriodoAnterior, calcularVariacion, elegirAgrupacion, sumarVentaNeta } from './tablero';

describe('tablero', () => {
  it('deberia agrupar por mes solo cuando el rango es largo', () => {
    expect(elegirAgrupacion('2026-12-01', '2026-12-31')).toBe('DIA');
    expect(elegirAgrupacion('2026-01-01', '2026-12-31')).toBe('MES');
  });

  it('deberia sumar las ventas netas sin decimales de mas', () => {
    expect(sumarVentaNeta([{ periodo: 'a', ventaNeta: 0.1 }, { periodo: 'b', ventaNeta: 0.2 }])).toBe(0.3);
  });

  it('deberia comparar con el periodo anterior de igual duracion', () => {
    expect(calcularPeriodoAnterior('2026-12-01', '2026-12-24')).toEqual({ desde: '2026-11-07', hasta: '2026-11-30' });
  });

  it('deberia calcular la variacion y no inventarla sin ventas anteriores', () => {
    expect(calcularVariacion(150, 100)).toBe(50);
    expect(calcularVariacion(10, 0)).toBeNull();
  });
});
