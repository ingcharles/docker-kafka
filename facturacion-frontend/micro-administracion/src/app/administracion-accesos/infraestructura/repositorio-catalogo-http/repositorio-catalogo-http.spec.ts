import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioCatalogoHttp } from './repositorio-catalogo-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioCatalogoHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioCatalogoHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioCatalogoHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar los permisos y solo los roles asignables', async () => {
    const { adaptador, http } = crear();
    const permisos = adaptador.listarPermisos({ page: 0, limit: 20 });
    (await esperarPeticion(http, 'http://api/identidad/accesos/permisos')).flush(PAGINA);
    expect(await permisos).toEqual(PAGINA);

    const roles = adaptador.listarRolesAsignables({ page: 0, limit: 20 });
    const peticion = await esperarPeticion(http, 'http://api/identidad/accesos/roles');
    expect(peticion.request.params.get('asignable')).toBe('true');
    peticion.flush(PAGINA);
    await roles;
  });
});
