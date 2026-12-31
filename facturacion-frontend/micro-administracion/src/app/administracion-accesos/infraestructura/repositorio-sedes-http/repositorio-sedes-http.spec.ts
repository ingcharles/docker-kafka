import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioSedesHttp } from './repositorio-sedes-http';

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioSedesHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioSedesHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioSedesHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir los establecimientos y puntos de la empresa activa ordenados por codigo', async () => {
    const { adaptador, http } = crear();
    const establecimientos = adaptador.listarEstablecimientos();
    (await esperarPeticion(http, 'http://api/empresas')).flush({ items: [{ id: 'e-1' }] });
    const peticion = await esperarPeticion(http, 'http://api/empresas/e-1/establecimientos');
    expect(peticion.request.params.get('sort')).toBe('codigo,asc');
    peticion.flush({ items: [{ id: 's-1' }] });
    expect(await establecimientos).toEqual([{ id: 's-1' }]);

    const puntos = adaptador.listarPuntos('s-1');
    (await esperarPeticion(http, 'http://api/empresas')).flush({ items: [{ id: 'e-1' }] });
    (await esperarPeticion(http, 'http://api/empresas/e-1/establecimientos/s-1/puntos-emision')).flush({ items: [] });
    expect(await puntos).toEqual([]);
  });
});
