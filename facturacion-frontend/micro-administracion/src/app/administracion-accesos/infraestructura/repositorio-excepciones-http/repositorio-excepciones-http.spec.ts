import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioExcepcionesHttp } from './repositorio-excepciones-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioExcepcionesHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioExcepcionesHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioExcepcionesHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar, guardar y quitar las excepciones de una persona en su empresa', async () => {
    const { adaptador, http } = crear();
    const base = 'http://api/identidad/empresas/1790012345001/usuarios/u-1/permisos';
    const listadas = adaptador.listar('1790012345001', 'u-1', { page: 0, limit: 20 });
    (await esperarPeticion(http, base)).flush(PAGINA);
    expect(await listadas).toEqual(PAGINA);

    const guardada = adaptador.guardar('1790012345001', 'u-1', 'ventas:write', 'DENEGAR' as never);
    const alta = await esperarPeticion(http, base + '/ventas%3Awrite');
    expect(alta.request.method).toBe('PUT');
    expect(alta.request.body).toEqual({ efecto: 'DENEGAR' });
    alta.flush(null);
    await guardada;

    const quitada = adaptador.quitar('1790012345001', 'u-1', 'ventas:write');
    const baja = await esperarPeticion(http, base + '/ventas%3Awrite');
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
    await quitada;
  });
});
