import { ERROR_NOMBRE_CATEGORIA, describirRutaCategoria, listarPadresPosibles, validarCategoria } from './categoria';
import type { Categoria } from './interfaces/categoria';

function crear(id: string, nombre: string, categoriaPadreId: string | null = null, activa = true): Categoria {
  return { id, nombre, categoriaPadreId, descripcion: null, activa, creadoEn: '' };
}

const BEBIDAS = crear('1', 'Bebidas');
const GASEOSAS = crear('2', 'Gaseosas', '1');
const SIN_AZUCAR = crear('3', 'Sin azúcar', '2');
const LACTEOS = crear('4', 'Lácteos');

describe('categoria', () => {
  it('deberia exigir el nombre', () => {
    expect(validarCategoria({ nombre: ' ', categoriaPadreId: '', descripcion: '', activa: true })).toEqual([ERROR_NOMBRE_CATEGORIA]);
    expect(validarCategoria({ nombre: 'Bebidas', categoriaPadreId: '', descripcion: '', activa: true })).toEqual([]);
  });

  it('deberia describir la categoria con sus ancestros', () => {
    const porId = new Map([BEBIDAS, GASEOSAS, SIN_AZUCAR].map((categoria) => [categoria.id, categoria]));
    expect(describirRutaCategoria(BEBIDAS, porId)).toBe('Bebidas');
    expect(describirRutaCategoria(SIN_AZUCAR, porId)).toBe('Bebidas › Gaseosas › Sin azúcar');
  });

  it('deberia omitir un padre que no esta en la lista y cortar un ciclo', () => {
    expect(describirRutaCategoria(GASEOSAS, new Map())).toBe('Gaseosas');
    const a = crear('a', 'A', 'b');
    const b = crear('b', 'B', 'a');
    expect(describirRutaCategoria(a, new Map([a, b].map((categoria) => [categoria.id, categoria])))).toBe('B › A');
  });

  it('deberia ofrecer como padre solo categorias activas que no sean la propia ni sus descendientes', () => {
    const todas = [BEBIDAS, GASEOSAS, SIN_AZUCAR, LACTEOS, crear('5', 'Inactiva', null, false)];
    expect(listarPadresPosibles(todas, null).map((categoria) => categoria.id)).toEqual(['1', '2', '3', '4']);
    expect(listarPadresPosibles(todas, '1').map((categoria) => categoria.id)).toEqual(['4']);
    expect(listarPadresPosibles(todas, '2').map((categoria) => categoria.id)).toEqual(['1', '4']);
  });
});
