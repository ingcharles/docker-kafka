import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALMACEN_TOKEN, CONFIGURACION_SHELL } from '../../aplicacion/puertos';
import { FuenteMenuHttp } from './fuente-menu-http';

const MANIFIESTO = {
  ventas: { label: 'Ventas', permission: 'ventas:read', tag: 'micro-ventas', menu: '/ventas/menu.json' },
  inventario: { label: 'Inventario', permission: 'inventario:read', tag: 'micro-inventario' },
};
const MENU_API = {
  permisos: ['ventas:read'],
  opciones: [
    { codigo: 'ventas', etiqueta: 'Ventas', opciones: [{ codigo: 'facturas', etiqueta: 'Facturas', ruta: 'facturas' }] },
    { codigo: 'sin-micro', etiqueta: 'Sin micro', opciones: [{ codigo: 'x', etiqueta: 'X', ruta: 'x' }] },
  ],
};

function crear(rutaMenu: string | undefined, responder: (url: string) => Response) {
  const pedir = vi.fn<(url: string, opciones?: RequestInit) => Promise<Response>>(async (url) =>
    url === '/mfes.json' ? new Response(JSON.stringify(MANIFIESTO)) : responder(url),
  );
  vi.stubGlobal('fetch', pedir);
  TestBed.configureTestingModule({
    providers: [
      FuenteMenuHttp,
      { provide: CONFIGURACION_SHELL, useValue: { apiUrl: 'http://api', rutaMenu } },
      { provide: ALMACEN_TOKEN, useValue: { leer: () => 'sesion' } },
    ],
  });
  return { fuente: TestBed.inject(FuenteMenuHttp), pedir };
}

describe('FuenteMenuHttp', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('deberia pedir el menu de la empresa y quitar lo que ningun micro atiende', async () => {
    const { fuente, pedir } = crear('/menu', () => new Response(JSON.stringify(MENU_API)));

    const resultado = await fuente.cargarMenu([], '1790012345001');

    expect(resultado.permisos).toEqual(['ventas:read']);
    expect(resultado.menu.map((opcion) => opcion.codigo)).toEqual(['ventas']);
    const llamada = pedir.mock.calls.find(([url]) => url.startsWith('http://api'))!;
    expect(llamada[0]).toBe('http://api/menu?ruc=1790012345001');
    expect(llamada[1]?.headers).toMatchObject({ Authorization: 'Bearer sesion' });
  });

  it('deberia avisar con el estado cuando la API falla', async () => {
    const { fuente } = crear('/menu', () => new Response('{}', { status: 503 }));

    await expect(fuente.cargarMenu([])).rejects.toThrow('503');
  });

  it('deberia armar el menu con los micros permitidos cuando no hay ruta de menu', async () => {
    const { fuente } = crear(undefined, () => new Response(JSON.stringify({ items: [] })));

    const resultado = await fuente.cargarMenu(['inventario:*']);

    expect(resultado.menu).toEqual([{ codigo: 'inventario', etiqueta: 'Inventario', opciones: [] }]);
  });
});
