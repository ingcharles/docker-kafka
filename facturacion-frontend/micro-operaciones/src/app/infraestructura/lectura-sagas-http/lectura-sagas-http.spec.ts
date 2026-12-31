import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LecturaSagasHttp } from './lectura-sagas-http';

const BASE = 'http://api/sagas';
const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [LecturaSagasHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { lectura: TestBed.inject(LecturaSagasHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('LecturaSagasHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiSagasUrl: BASE })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir la pagina con los filtros que tienen valor', async () => {
    const { lectura, http } = crear();
    const pedida = lectura.listar({ page: 1, limit: 10 }, { state: 'FALLIDO', claveAcceso: '' } as never);

    const peticion = await esperarPeticion(http, BASE);
    expect(peticion.request.params.get('page')).toBe('1');
    expect(peticion.request.params.get('limit')).toBe('10');
    expect(peticion.request.params.get('state')).toBe('FALLIDO');
    expect(peticion.request.params.has('claveAcceso')).toBe(false);
    peticion.flush(PAGINA);

    expect(await pedida).toEqual(PAGINA);
  });

  it('deberia pedir una saga por su comprobante', async () => {
    const { lectura, http } = crear();
    const pedida = lectura.obtener('c-1');

    (await esperarPeticion(http, `${BASE}/c-1`)).flush({ comprobanteId: 'c-1' });

    expect(await pedida).toEqual({ comprobanteId: 'c-1' });
  });
});
