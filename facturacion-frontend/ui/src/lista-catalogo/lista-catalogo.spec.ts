import { describe, expect, it, vi } from 'vitest';
import { ListaCatalogo } from './lista-catalogo';

const TIPOS = [
  { valor: 'FACTURA', texto: 'Factura' },
  { valor: 'NOTA_CREDITO', texto: 'Nota de crédito' },
];

describe('ListaCatalogo', () => {
  it('deberia cargar el catalogo y armar las opciones del combo', async () => {
    const lista = new ListaCatalogo(async () => TIPOS);
    await lista.cargar();
    expect(lista.opciones()).toEqual(TIPOS);
    expect(lista.obtenerTexto('NOTA_CREDITO')).toBe('Nota de crédito');
    expect(lista.obtenerTexto('RETENCION')).toBe('RETENCION');
  });

  it('deberia dar el valor que el catalogo marca como predeterminado', async () => {
    const lista = new ListaCatalogo(async () => [TIPOS[0], { ...TIPOS[1], predeterminado: true }]);
    expect(lista.predeterminado()).toBeUndefined();
    await lista.cargar();
    expect(lista.predeterminado()).toBe('NOTA_CREDITO');
  });

  it('deberia pedir el catalogo una sola vez salvo que se fuerce', async () => {
    const cargador = vi.fn(async () => TIPOS);
    const lista = new ListaCatalogo(cargador);
    await lista.cargar();
    await lista.cargar();
    expect(cargador).toHaveBeenCalledTimes(1);
    await lista.cargar(true);
    expect(cargador).toHaveBeenCalledTimes(2);
  });

  it('deberia guardar el error y dejar la lista vacia si la API falla', async () => {
    const lista = new ListaCatalogo(async () => {
      throw new Error('sin conexión');
    });
    await lista.cargar();
    expect(lista.elementos()).toEqual([]);
    expect(lista.error()).toBeDefined();
    expect(lista.cargando()).toBe(false);
  });
});
