import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { CatalogoEstadosSagaHttp } from './catalogo-estados-saga-http';

const BASE = 'http://api';

function crear() {
  TestBed.configureTestingModule({ providers: [CatalogoEstadosSagaHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { catalogo: TestBed.inject(CatalogoEstadosSagaHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('CatalogoEstadosSagaHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: BASE })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia recorrer las paginas del catalogo y armar valor y texto', async () => {
    const { catalogo, http } = crear();
    const pedidos = catalogo.listar();
    const url = `${BASE}/catalogos/estado_saga`;

    const primera = await esperarPeticion(http, url);
    expect(primera.request.params.get('activo')).toBe('true');
    primera.flush({ items: [{ codigo: 'INICIADA', descripcion: 'Iniciada' }], page: 0, limit: 200, total: 2, totalPages: 2 });
    (await esperarPeticion(http, url)).flush({ items: [{ codigo: 'FALLIDA', descripcion: 'Fallida' }], page: 1, limit: 200, total: 2, totalPages: 2 });

    expect(await pedidos).toEqual([{ valor: 'INICIADA', texto: 'Iniciada' }, { valor: 'FALLIDA', texto: 'Fallida' }]);
  });
});
