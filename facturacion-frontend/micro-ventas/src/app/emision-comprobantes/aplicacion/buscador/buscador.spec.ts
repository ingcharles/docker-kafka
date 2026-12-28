import { Buscador } from './buscador';

describe('Buscador', () => {
  it('deberia guardar lo encontrado y avisar cuando no hay nada', async () => {
    const buscador = new Buscador<string>();

    await buscador.buscar(' a ', async (texto) => [texto], 'nada');
    expect(buscador.encontrados()).toEqual(['a']);
    expect(buscador.aviso()).toBe('');

    await buscador.buscar('b', async () => [], 'nada');
    expect(buscador.aviso()).toBe('nada');
  });

  it('deberia mostrar la falla de la consulta', async () => {
    const buscador = new Buscador<string>();

    await buscador.buscar('a', () => Promise.reject(new Error('x')), 'nada');

    expect(buscador.fallo()).toBe(true);
    expect(buscador.aviso()).not.toBe('');
  });
});
