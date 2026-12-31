import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioEstablecimientosHttp } from './repositorio-establecimientos-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioEstablecimientosHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioEstablecimientosHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioEstablecimientosHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar, crear y actualizar establecimientos', async () => {
    const { adaptador, http } = crear();
    const base = 'http://api/empresas/e-1/establecimientos';
    const listados = adaptador.listar('e-1', { page: 0, limit: 20 });
    (await esperarPeticion(http, base)).flush(PAGINA);
    expect(await listados).toEqual(PAGINA);

    const creado = adaptador.crear('e-1', { codigo: '001' } as never);
    const alta = await esperarPeticion(http, base);
    expect(alta.request.method).toBe('POST');
    alta.flush(null);
    await creado;

    const actualizado = adaptador.actualizar('e-1', 's-1', {} as never);
    const cambio = await esperarPeticion(http, base + '/s-1');
    expect(cambio.request.method).toBe('PUT');
    cambio.flush(null);
    await actualizado;
  });

  it('deberia manejar los puntos de emision enviando nula la descripcion vacia', async () => {
    const { adaptador, http } = crear();
    const base = 'http://api/empresas/e-1/establecimientos/s-1/puntos-emision';
    const listados = adaptador.listarPuntos('e-1', 's-1', { page: 0, limit: 20 });
    (await esperarPeticion(http, base)).flush(PAGINA);
    await listados;

    const creado = adaptador.crearPunto('e-1', 's-1', { codigo: '001', descripcion: '' } as never);
    const alta = await esperarPeticion(http, base);
    expect(alta.request.body).toEqual({ codigo: '001', descripcion: null });
    alta.flush(null);
    await creado;

    const actualizado = adaptador.actualizarPunto('e-1', 's-1', 'p-1', { descripcion: 'Caja' } as never);
    const cambio = await esperarPeticion(http, base + '/p-1');
    expect(cambio.request.body).toEqual({ descripcion: 'Caja' });
    cambio.flush(null);
    await actualizado;
  });
});
