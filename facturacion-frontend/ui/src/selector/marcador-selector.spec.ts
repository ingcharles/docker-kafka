import { describe, expect, it } from 'vitest';
import { MARCADOR_POR_OMISION, calcularMarcador } from './marcador-selector';

const OPCIONES = [{ valor: 'a', texto: 'A' }, { valor: 'b', texto: 'B' }];

describe('calcularMarcador', () => {
  it('deberia mostrar Seleccione sin poder volver a elegirlo cuando no hay marcador ni fila vacia', () => {
    expect(calcularMarcador(undefined, OPCIONES)).toEqual({ texto: MARCADOR_POR_OMISION, elegible: false });
    expect(MARCADOR_POR_OMISION).toBe('Seleccione...');
  });

  it('deberia usar el marcador explicito como una fila elegible', () => {
    expect(calcularMarcador('Sin unidad', OPCIONES)).toEqual({ texto: 'Sin unidad', elegible: true });
  });

  it('deberia no agregar otra fila cuando la lista ya trae su fila vacia', () => {
    expect(calcularMarcador(undefined, [{ valor: '', texto: 'Todos' }, ...OPCIONES])).toBeNull();
  });

  it('deberia mostrar Seleccione aunque la lista este vacia', () => {
    expect(calcularMarcador(undefined, [])).toEqual({ texto: MARCADOR_POR_OMISION, elegible: false });
  });
});
