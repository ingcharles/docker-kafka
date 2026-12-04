import { describe, expect, it } from 'vitest';
import { crearTraceparent } from './trazas';

describe('crearTraceparent', () => {
  it('deberia armar el formato W3C con los bytes recibidos', () => {
    const generar = (cantidad: number) => new Uint8Array(cantidad).fill(0xab);
    expect(crearTraceparent(generar)).toBe(`00-${'ab'.repeat(16)}-${'ab'.repeat(8)}-01`);
  });

  it('deberia generar identificadores distintos en cada llamada', () => {
    const formato = /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/;
    const primero = crearTraceparent();
    expect(primero).toMatch(formato);
    expect(crearTraceparent()).not.toBe(primero);
  });
});
