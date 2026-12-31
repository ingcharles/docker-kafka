import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { CatalogosPasosSagaHttp } from './catalogos-pasos-saga-http';

const BASE = 'http://api';

function crear() {
  TestBed.configureTestingModule({ providers: [CatalogosPasosSagaHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { catalogos: TestBed.inject(CatalogosPasosSagaHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

function armarPagina(codigo: string) {
  return { items: [{ codigo, descripcion: codigo.toLowerCase() }], page: 0, limit: 200, total: 1, totalPages: 1 };
}

describe('CatalogosPasosSagaHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: BASE })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir cada catalogo por su nombre', async () => {
    const { catalogos, http } = crear();
    const pasos = catalogos.listarPasos();
    (await esperarPeticion(http, `${BASE}/catalogos/paso_saga`)).flush(armarPagina('FIRMA'));
    expect(await pasos).toEqual([{ valor: 'FIRMA', texto: 'firma' }]);

    const estados = catalogos.listarEstadosPaso();
    (await esperarPeticion(http, `${BASE}/catalogos/estado_paso_saga`)).flush(armarPagina('OK'));
    expect(await estados).toEqual([{ valor: 'OK', texto: 'ok' }]);
  });
});
