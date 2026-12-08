import { describe, expect, it } from 'vitest';
import type { AccionTabla } from './accion';
import { repartirAcciones } from './reparto';

const accion = (etiqueta: string): AccionTabla<string> => ({ etiqueta, icono: 'ver', ejecutar: () => undefined });

describe('repartirAcciones', () => {
  it('deberia no devolver nada cuando no hay acciones', () => {
    expect(repartirAcciones([])).toEqual({ directas: [], menu: [] });
  });

  it('deberia mostrar una y dos acciones directamente', () => {
    expect(repartirAcciones([accion('a')]).menu).toEqual([]);
    const dos = repartirAcciones([accion('a'), accion('b')]);
    expect(dos.directas.map((a) => a.etiqueta)).toEqual(['a', 'b']);
    expect(dos.menu).toEqual([]);
  });

  it('deberia dejar la primera a la vista y mandar el resto al menu con mas de dos', () => {
    const reparto = repartirAcciones([accion('a'), accion('b'), accion('c'), accion('d')]);
    expect(reparto.directas.map((a) => a.etiqueta)).toEqual(['a']);
    expect(reparto.menu.map((a) => a.etiqueta)).toEqual(['b', 'c', 'd']);
  });
});
