import { ErrorApi } from '@facturacion-frontend/comun';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConfiguracionShell } from '../../aplicacion/interfaces/configuracion-shell';
import { RecuperacionContrasenaHttp } from './recuperacion-contrasena-http';

const CONFIGURACION = {
  apiUrl: 'http://api',
  rutaRecuperarContrasena: '/recuperar',
  rutaRestablecerContrasena: '/restablecer',
  rutaCambiarContrasena: '/cambiar',
} as ConfiguracionShell;

function crear(respuesta: () => Response | Promise<Response>) {
  const pedir = vi.fn<(url: string, opciones: RequestInit) => Promise<Response>>(async () => respuesta());
  vi.stubGlobal('fetch', pedir);
  return { recuperacion: new RecuperacionContrasenaHttp(CONFIGURACION), pedir };
}

describe('RecuperacionContrasenaHttp', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('deberia solicitar y restablecer sin enviar ninguna sesion', async () => {
    const { recuperacion, pedir } = crear(() => new Response(null, { status: 204 }));

    await recuperacion.solicitar('ana@ejemplo.com');
    await recuperacion.restablecer('enlace', 'nueva');

    expect(pedir.mock.calls[0]![0]).toBe('http://api/recuperar');
    expect(pedir.mock.calls[0]![1].body).toBe(JSON.stringify({ email: 'ana@ejemplo.com' }));
    expect(pedir.mock.calls[1]![1].body).toBe(JSON.stringify({ token: 'enlace', passwordNueva: 'nueva' }));
    expect(pedir.mock.calls[1]![1].headers).not.toHaveProperty('Authorization');
  });

  it('deberia cambiar la contrasena con PATCH y la sesion', async () => {
    const { recuperacion, pedir } = crear(() => new Response(null, { status: 204 }));

    await recuperacion.cambiar('sesion', 'actual', 'nueva');

    const [url, opciones] = pedir.mock.calls[0]!;
    expect(url).toBe('http://api/cambiar');
    expect(opciones.method).toBe('PATCH');
    expect(opciones.headers).toMatchObject({ Authorization: 'Bearer sesion' });
  });

  it('deberia convertir un rechazo y la falta de red en ErrorApi', async () => {
    await expect(crear(() => new Response('{}', { status: 400 })).recuperacion.solicitar('a@b.com')).rejects.toBeInstanceOf(ErrorApi);
    await expect(crear(() => Promise.reject(new TypeError('sin red'))).recuperacion.solicitar('a@b.com')).rejects.toBeInstanceOf(ErrorApi);
  });
});
