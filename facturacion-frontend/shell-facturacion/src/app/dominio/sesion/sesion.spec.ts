import { MARGEN_RENOVACION_MS, estaVigente, normalizarNombreUsuario, obtenerInicial, resolverPermisos } from './sesion';
import type { PerfilRemoto } from './interfaces/perfil-remoto';
import type { TokenEmpresa } from './interfaces/token-empresa';

const usuario = { nombre: 'ana' };

describe('resolverPermisos', () => {
  it('deberia usar los permisos que envia la API', () => {
    const perfil: PerfilRemoto = { usuario, permisos: ['ventas:read', 'ventas:read'], roles: ['ADMIN'] };
    expect(resolverPermisos(perfil, { ADMIN: ['*'] })).toEqual(['ventas:read']);
  });

  it('deberia traducir los roles con la tabla de la configuracion', () => {
    const perfil: PerfilRemoto = { usuario, permisos: [], roles: ['OPERADOR', 'LECTURA', 'DESCONOCIDO'] };
    const tabla = { OPERADOR: ['ventas:read', 'ventas:write'], LECTURA: ['ventas:read'] };
    expect(resolverPermisos(perfil, tabla)).toEqual(['ventas:read', 'ventas:write']);
  });

  it('deberia quedar sin permisos si no hay tabla', () => {
    expect(resolverPermisos({ usuario, permisos: [], roles: ['ADMIN'] })).toEqual([]);
  });
});

describe('obtenerInicial', () => {
  it('deberia devolver la primera letra en mayuscula', () => {
    expect(obtenerInicial({ nombre: '  ana' })).toBe('A');
  });
});

describe('normalizarNombreUsuario', () => {
  it('deberia recortar el nombre y limitar su largo', () => {
    expect(normalizarNombreUsuario('  Ana Paz  ')).toBe('Ana Paz');
    expect(normalizarNombreUsuario('x'.repeat(200))).toHaveLength(80);
  });

  it('deberia descartar lo que no es un texto con contenido', () => {
    expect(normalizarNombreUsuario('   ')).toBeNull();
    expect(normalizarNombreUsuario(undefined)).toBeNull();
    expect(normalizarNombreUsuario({ nombre: 'x' })).toBeNull();
  });
});

describe('estaVigente', () => {
  const token: TokenEmpresa = { ruc: '1710034065001', token: 't', venceEn: 1_000_000 };

  it('deberia estar vigente si falta mas que el margen de renovacion', () => {
    expect(estaVigente(token, '1710034065001', token.venceEn - MARGEN_RENOVACION_MS - 1)).toBe(true);
  });

  it('deberia pedir uno nuevo dentro del margen de renovacion o ya vencido', () => {
    expect(estaVigente(token, '1710034065001', token.venceEn - MARGEN_RENOVACION_MS)).toBe(false);
    expect(estaVigente(token, '1710034065001', token.venceEn + 1)).toBe(false);
  });

  it('deberia no servir para otra empresa', () => {
    expect(estaVigente(token, '1722039953001', 0)).toBe(false);
  });
});
