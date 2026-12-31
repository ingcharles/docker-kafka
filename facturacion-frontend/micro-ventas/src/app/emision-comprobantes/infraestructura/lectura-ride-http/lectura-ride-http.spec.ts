import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LecturaRideHttp } from './lectura-ride-http';

function crear() {
  TestBed.configureTestingModule({ providers: [LecturaRideHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(LecturaRideHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('LecturaRideHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir el RIDE como archivo', async () => {
    const { adaptador, http } = crear();
    const ride = adaptador.obtener('c-1');

    const peticion = await esperarPeticion(http, 'http://api/c/comprobantes/c-1/ride');
    expect(peticion.request.responseType).toBe('blob');
    peticion.flush(new Blob(['pdf']));

    expect((await ride).size).toBe(3);
  });
});
