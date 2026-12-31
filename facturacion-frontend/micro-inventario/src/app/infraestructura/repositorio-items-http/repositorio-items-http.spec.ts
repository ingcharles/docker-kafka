import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioItemsHttp } from './repositorio-items-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

const CAMBIOS = {
  categoriaId: 'c-1', descripcion: ' Agua ', precioUnitario: 1.5, unidadMedida: ' ', stockMinimo: null,
  codigoPorcentajeIva: '4', codigoIce: '', codigoIrbpnr: ' 5001 ',
};

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioItemsHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioItemsHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioItemsHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/inventario', apiCatalogosUrl: 'http://api/comprobantes' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar con los filtros', async () => {
    const { adaptador, http } = crear();
    const pedidos = adaptador.listar({ page: 2, limit: 10 }, { q: 'agua' } as never);

    const peticion = await esperarPeticion(http, 'http://api/inventario/items');
    expect(peticion.request.params.get('page')).toBe('2');
    expect(peticion.request.params.get('q')).toBe('agua');
    peticion.flush(PAGINA);

    expect(await pedidos).toEqual(PAGINA);
  });

  it('deberia crear normalizando los opcionales vacios', async () => {
    const { adaptador, http } = crear();
    const creado = adaptador.crear('1790012345001', {
      ...CAMBIOS, tipo: 'BIEN', codigoPrincipal: ' A-1 ', codigoAuxiliar: '', bodegaId: '', cantidadInicial: null, costoInicial: 0.8,
    } as never);

    const peticion = await esperarPeticion(http, 'http://api/inventario/items');
    expect(peticion.request.body).toEqual({
      categoriaId: 'c-1', descripcion: 'Agua', precioUnitario: 1.5, unidadMedida: null, stockMinimo: 0,
      codigoPorcentajeIva: '4', codigoIce: null, codigoIrbpnr: '5001', ruc: '1790012345001', tipo: 'BIEN', codigoPrincipal: 'A-1',
      codigoAuxiliar: null, bodegaId: null, cantidadInicial: 0, costoInicial: 0.8,
    });
    peticion.flush(null);
    await creado;
  });

  it('deberia actualizar con el estado y sin los datos de alta', async () => {
    const { adaptador, http } = crear();
    const actualizado = adaptador.actualizar('i-1', { ...CAMBIOS, activo: false } as never);

    const peticion = await esperarPeticion(http, 'http://api/inventario/items/i-1');
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body.activo).toBe(false);
    expect(peticion.request.body.codigoPrincipal).toBeUndefined();
    peticion.flush(null);
    await actualizado;
  });
});
