import { decodificarJwt, estaVencido, obtenerVencimiento } from './jwt';

function crearToken(payload: object): string {
  const base64 = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `cabecera.${base64}.firma`;
}

describe('jwt', () => {
  it('deberia leer el payload con acentos', () => {
    const token = `x.${btoa(String.fromCharCode(...new TextEncoder().encode('{"name":"José"}')))}.y`;
    expect(decodificarJwt(token)?.['name']).toBe('José');
  });

  it('deberia devolver null si el token no es un JWT', () => {
    expect(decodificarJwt('no-es-un-token')).toBeNull();
    expect(obtenerVencimiento('no-es-un-token')).toBeNull();
  });

  it('deberia calcular el vencimiento en milisegundos', () => {
    expect(obtenerVencimiento(crearToken({ exp: 100 }))).toBe(100_000);
  });

  it('deberia saber si el token ya vencio', () => {
    const token = crearToken({ exp: 100 });
    expect(estaVencido(token, 99_999)).toBe(false);
    expect(estaVencido(token, 100_000)).toBe(true);
    expect(estaVencido(crearToken({ sub: 'sin-exp' }), Date.now())).toBe(false);
  });
});
