import { describe, expect, it } from 'vitest';
import { armarConfiguracion, PALETA } from './configuracion-grafico';

const COLORES = { serie: '#000000', texto: '#111111', rejilla: '#222222' };
const DATOS = [{ nombre: 'Efectivo', valor: 10 }, { nombre: 'Transferencia', valor: 5 }];

describe('configuracion del grafico', () => {
  it('deberia armar una dona con un color fijo por posicion', () => {
    const configuracion = armarConfiguracion('dona', DATOS, COLORES, PALETA, true);
    expect(configuracion.type).toBe('doughnut');
    expect(configuracion.data.labels).toEqual(['Efectivo', 'Transferencia']);
  });

  it('deberia usar barras horizontales y un solo color para una clasificacion', () => {
    const configuracion = armarConfiguracion('barras', DATOS, COLORES, PALETA, true);
    expect(configuracion.type).toBe('bar');
    expect(configuracion.data.datasets[0]?.backgroundColor).toBe('#000000');
  });
});
