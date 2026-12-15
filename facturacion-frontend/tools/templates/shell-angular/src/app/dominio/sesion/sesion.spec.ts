import { obtenerInicial, resolverPermisos } from './sesion';
import type { PerfilRemoto } from './interfaces/perfil-remoto';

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
