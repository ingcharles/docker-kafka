import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioEmisorHttp } from './repositorio-emisor-http';

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioEmisorHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioEmisorHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioEmisorHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia dar la empresa de la credencial o null', async () => {
    const { adaptador, http } = crear();
    const empresa = adaptador.obtenerEmpresa();
    (await esperarPeticion(http, 'http://api/e')).flush({ items: [] });

    expect(await empresa).toBeNull();
  });

  it('deberia dejar solo los establecimientos y puntos activos', async () => {
    const { adaptador, http } = crear();
    const establecimientos = adaptador.listarEstablecimientos('e-1');
    (await esperarPeticion(http, 'http://api/e/e-1/establecimientos')).flush({ items: [{ id: 'a', activo: true }, { id: 'b', activo: false }], page: 0, limit: 200, total: 1, totalPages: 1 });
    expect(await establecimientos).toEqual([{ id: 'a', activo: true }]);

    const puntos = adaptador.listarPuntos('e-1', 'a');
    (await esperarPeticion(http, 'http://api/e/e-1/establecimientos/a/puntos-emision')).flush({ items: [{ id: 'a', activo: true }, { id: 'b', activo: false }], page: 0, limit: 200, total: 1, totalPages: 1 });
    expect(await puntos).toEqual([{ id: 'a', activo: true }]);
  });
});
