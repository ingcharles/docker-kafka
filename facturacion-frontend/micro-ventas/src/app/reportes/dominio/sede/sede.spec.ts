import { buscarEstablecimiento, describirEstablecimiento, describirPuntoEmision } from './sede';

const MATRIZ = { id: 'e1', codigo: '001', direccion: 'Av. Amazonas' };

describe('sede', () => {
  it('deberia describir el establecimiento con su codigo y direccion', () => {
    expect(describirEstablecimiento(MATRIZ)).toBe('001 · Av. Amazonas');
  });

  it('deberia describir el punto de emision con su descripcion si la tiene', () => {
    expect(describirPuntoEmision({ id: 'p1', codigo: '002', descripcion: 'Caja 2' })).toBe('002 · Caja 2');
    expect(describirPuntoEmision({ id: 'p1', codigo: '002', descripcion: null })).toBe('002');
  });

  it('deberia buscar el establecimiento por codigo', () => {
    expect(buscarEstablecimiento([MATRIZ], '001')).toBe(MATRIZ);
    expect(buscarEstablecimiento([MATRIZ], '009')).toBeNull();
  });
});
