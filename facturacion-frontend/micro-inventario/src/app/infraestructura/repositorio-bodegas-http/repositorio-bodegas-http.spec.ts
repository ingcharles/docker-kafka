import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioBodegasHttp } from './repositorio-bodegas-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioBodegasHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioBodegasHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioBodegasHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/inventario', apiCatalogosUrl: 'http://api/comprobantes' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar con los filtros', async () => {
    const { adaptador, http } = crear();
    const pedidas = adaptador.listar({ page: 0, limit: 20 }, { q: 'norte' } as never);

    const peticion = await esperarPeticion(http, 'http://api/inventario/bodegas');
    expect(peticion.request.params.get('q')).toBe('norte');
    peticion.flush(PAGINA);

    expect(await pedidas).toEqual(PAGINA);
  });

  it('deberia pedir las existencias de un item', async () => {
    const { adaptador, http } = crear();
    const pedidas = adaptador.listarExistencias('i 1');

    (await esperarPeticion(http, 'http://api/inventario/items/i%201/existencias')).flush([]);

    expect(await pedidas).toEqual([]);
  });

  it('deberia recortar los textos y dejar la direccion vacia como nula al crear', async () => {
    const { adaptador, http } = crear();
    const creada = adaptador.crear({ codigo: ' B1 ', nombre: ' Norte ', direccion: '  ' } as never);

    const peticion = await esperarPeticion(http, 'http://api/inventario/bodegas');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ codigo: 'B1', nombre: 'Norte', direccion: null });
    peticion.flush(null);
    await creada;
  });

  it('deberia actualizar sin enviar el codigo', async () => {
    const { adaptador, http } = crear();
    const actualizada = adaptador.actualizar('b-1', { codigo: 'B1', nombre: 'Sur', direccion: 'Av. 1', activa: false, esPrincipal: true } as never);

    const peticion = await esperarPeticion(http, 'http://api/inventario/bodegas/b-1');
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({ nombre: 'Sur', direccion: 'Av. 1', activa: false, esPrincipal: true });
    peticion.flush(null);
    await actualizada;
  });
});
