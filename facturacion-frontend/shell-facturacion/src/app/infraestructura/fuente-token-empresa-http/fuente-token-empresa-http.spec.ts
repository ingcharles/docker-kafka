import { TestBed } from '@angular/core/testing';
import { ErrorApi } from '@facturacion-frontend/comun';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONFIGURACION_SHELL, ErrorAutenticacion } from '../../aplicacion/puertos';
import { FuenteTokenEmpresaHttp } from './fuente-token-empresa-http';

const RUC = '1790012345001';
const VENCE = '2026-12-31T23:00:00Z';

function crear(respuesta: () => Response | Promise<Response>) {
  const pedir = vi.fn<(url: string, opciones: RequestInit) => Promise<Response>>(async () => respuesta());
  vi.stubGlobal('fetch', pedir);
  TestBed.configureTestingModule({ providers: [FuenteTokenEmpresaHttp, { provide: CONFIGURACION_SHELL, useValue: { apiUrl: 'http://api' } }] });
  return { fuente: TestBed.inject(FuenteTokenEmpresaHttp), pedir };
}

describe('FuenteTokenEmpresaHttp', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('deberia pedir el token de la empresa con la sesion y convertir su vencimiento', async () => {
    const { fuente, pedir } = crear(() => new Response(JSON.stringify({ token: 't-1', expiraEn: VENCE })));

    const token = await fuente.obtener(RUC, 'sesion');

    expect(token).toEqual({ ruc: RUC, token: 't-1', venceEn: Date.parse(VENCE) });
    const [url, opciones] = pedir.mock.calls[0]!;
    expect(url).toBe(`http://api/identidad/api/v1/usuarios/me/empresas/${RUC}/token`);
    expect(opciones.method).toBe('POST');
    expect(opciones.headers).toMatchObject({ Authorization: 'Bearer sesion' });
  });

  it('deberia tratar un 401 como sesion no valida', async () => {
    const { fuente } = crear(() => new Response('{}', { status: 401 }));

    await expect(fuente.obtener(RUC, 'sesion')).rejects.toBeInstanceOf(ErrorAutenticacion);
  });

  it('deberia convertir otro error y la falta de red en ErrorApi', async () => {
    const prohibido = crear(() => new Response('{}', { status: 403 }));
    await expect(prohibido.fuente.obtener(RUC, 'sesion')).rejects.toBeInstanceOf(ErrorApi);

    TestBed.resetTestingModule();
    const sinRed = crear(() => Promise.reject(new TypeError('sin red')));
    await expect(sinRed.fuente.obtener(RUC, 'sesion')).rejects.toBeInstanceOf(ErrorApi);
  });

  it('deberia rechazar una respuesta sin token', async () => {
    const { fuente } = crear(() => new Response('{}'));

    await expect(fuente.obtener(RUC, 'sesion')).rejects.toThrow('token de empresa');
  });
});
