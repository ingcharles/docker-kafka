import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioEmpresasHttp } from './repositorio-empresas-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioEmpresasHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioEmpresasHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioEmpresasHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar mis empresas y abandonar una', async () => {
    const { adaptador, http } = crear();
    const listadas = adaptador.listar({ page: 0, limit: 20 });
    (await esperarPeticion(http, 'http://api/identidad/usuarios/me/empresas')).flush(PAGINA);
    expect(await listadas).toEqual(PAGINA);

    const abandonada = adaptador.abandonar('1790012345001');
    const baja = await esperarPeticion(http, 'http://api/identidad/usuarios/me/empresas/1790012345001');
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
    await abandonada;
  });
});
