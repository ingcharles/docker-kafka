import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BusquedaClientesHttp, BusquedaItemsHttp } from './busqueda-http';

function crear() {
  TestBed.configureTestingModule({ providers: [BusquedaItemsHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(BusquedaItemsHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('BusquedaItemsHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia buscar solo items activos en inventario', async () => {
    const { adaptador, http } = crear();
    const buscados = adaptador.buscar('agua');

    const peticion = await esperarPeticion(http, 'http://api/i/items');
    expect(peticion.request.params.get('q')).toBe('agua');
    expect(peticion.request.params.get('activo')).toBe('true');
    peticion.flush({ items: [{ id: 'i-1' }] });

    expect(await buscados).toEqual([{ id: 'i-1' }]);
  });

  it('deberia buscar clientes activos en comprobantes', async () => {
    TestBed.configureTestingModule({ providers: [BusquedaClientesHttp] });
    const { http } = crear();
    const buscados = TestBed.inject(BusquedaClientesHttp).buscar('ana');

    const peticion = await esperarPeticion(http, 'http://api/c/clientes');
    expect(peticion.request.params.get('activo')).toBe('true');
    peticion.flush({ items: [] });

    expect(await buscados).toEqual([]);
  });
});
