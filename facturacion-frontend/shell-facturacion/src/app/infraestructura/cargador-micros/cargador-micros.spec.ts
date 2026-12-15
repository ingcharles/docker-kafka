import { describe, expect, it } from 'vitest';
import { buscarMicroDelModulo } from './cargador-micros';
import type { Manifiesto } from './tipos/manifiesto';

const MANIFIESTO: Manifiesto = {
  ventas: { label: 'Ventas', tag: 'micro-ventas', modulos: ['clientes', 'emision-comprobantes'] },
  inventario: { label: 'Inventario', tag: 'micro-inventario' },
};

describe('buscarMicroDelModulo', () => {
  it('deberia encontrar el micro que declara el modulo en su lista', () => {
    expect(buscarMicroDelModulo(MANIFIESTO, 'clientes')).toBe('ventas');
    expect(buscarMicroDelModulo(MANIFIESTO, 'emision-comprobantes')).toBe('ventas');
  });

  it('deberia atender con el micro que se llama como el modulo si no declara lista', () => {
    expect(buscarMicroDelModulo(MANIFIESTO, 'inventario')).toBe('inventario');
  });

  it('deberia no resolver un modulo que ningun micro atiende ni el nombre de un micro que declara modulos', () => {
    expect(buscarMicroDelModulo(MANIFIESTO, 'contabilidad')).toBeUndefined();
    expect(buscarMicroDelModulo(MANIFIESTO, 'ventas')).toBeUndefined();
  });
});
