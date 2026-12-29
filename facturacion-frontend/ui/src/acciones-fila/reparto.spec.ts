import { describe, expect, it } from 'vitest';
import type { AccionTabla } from './interfaces/accion-tabla';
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

  it('deberia agrupar todas en el menu con mas de dos', () => {
    const tres = repartirAcciones([accion('a'), accion('b'), accion('c')]);
    expect(tres.directas).toEqual([]);
    expect(tres.menu.map((a) => a.etiqueta)).toEqual(['a', 'b', 'c']);
    const cuatro = repartirAcciones([accion('a'), accion('b'), accion('c'), accion('d')]);
    expect(cuatro.directas).toEqual([]);
    expect(cuatro.menu.map((a) => a.etiqueta)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('deberia ordenar las acciones alfabeticamente por su etiqueta', () => {
    const originales = [accion('Ver'), accion('Árbol'), accion('Editar')];
    expect(repartirAcciones(originales).menu.map((a) => a.etiqueta)).toEqual(['Árbol', 'Editar', 'Ver']);
    expect(repartirAcciones([accion('b'), accion('a')]).directas.map((a) => a.etiqueta)).toEqual(['a', 'b']);
    expect(originales[0].etiqueta).toBe('Ver');
  });
});
