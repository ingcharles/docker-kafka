import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONFIGURACION_DE_PRUEBA } from '../../aplicacion/dobles-en-memoria';
import { ClienteAutenticacionHttp } from './cliente-autenticacion-http';

const EMPRESA = { ruc: '1710034065001', rol: 'ADMIN', razonSocial: 'Comercial' };

function responder(cuerpo: unknown, estado = 200) {
  const pedir = vi.fn().mockResolvedValue({ ok: estado < 400, status: estado, json: () => Promise.resolve(cuerpo) });
  vi.stubGlobal('fetch', pedir);
  return pedir;
}

function crear(): ClienteAutenticacionHttp {
  return new ClienteAutenticacionHttp({ ...CONFIGURACION_DE_PRUEBA, apiUrl: 'http://api', rutaPerfil: '/usuarios/me' });
}

describe('ClienteAutenticacionHttp', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('deberia pedir las empresas de diez en diez y avisar si quedan mas', async () => {
    const pedir = responder({ items: [EMPRESA], totalPages: 3 });

    expect(await crear().listarEmpresas('t-1', 1)).toEqual({ empresas: [EMPRESA], hayMas: true });

    expect(pedir.mock.calls[0][0]).toBe('http://api/usuarios/me/empresas?page=1&limit=10');
    expect(pedir.mock.calls[0][1].headers.Authorization).toBe('Bearer t-1');
  });

  it('deberia avisar que no quedan mas en la ultima pagina', async () => {
    responder({ items: [EMPRESA], totalPages: 3 });

    expect((await crear().listarEmpresas('t', 2)).hayMas).toBe(false);
  });

  it('deberia fallar si la API rechaza una pagina', async () => {
    responder({ codigo: 'GEN-500', message: 'No disponible' }, 500);

    await expect(crear().listarEmpresas('t', 1)).rejects.toThrow('No disponible');
  });
});
