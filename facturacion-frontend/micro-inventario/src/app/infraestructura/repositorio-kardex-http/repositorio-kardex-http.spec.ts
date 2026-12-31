import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioKardexHttp } from './repositorio-kardex-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioKardexHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioKardexHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioKardexHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/inventario', apiCatalogosUrl: 'http://api/comprobantes' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar los movimientos de un item', async () => {
    const { adaptador, http } = crear();
    const pedidos = adaptador.listar('i-1', { page: 0, limit: 20 }, { desde: '2026-12-01' } as never);

    const peticion = await esperarPeticion(http, 'http://api/inventario/items/i-1/kardex');
    expect(peticion.request.params.get('desde')).toBe('2026-12-01');
    peticion.flush(PAGINA);

    expect(await pedidos).toEqual(PAGINA);
  });

  it('deberia registrar una entrada dejando nulos los textos vacios', async () => {
    const { adaptador, http } = crear();
    const registrada = adaptador.registrarEntrada('i-1', { bodegaId: '', cantidad: 5, costoUnitario: 2, referenciaDocumento: ' ', motivo: ' compra ' });

    const peticion = await esperarPeticion(http, 'http://api/inventario/items/i-1/kardex/entradas');
    expect(peticion.request.body).toEqual({ bodegaId: null, cantidad: 5, costoUnitario: 2, referenciaDocumento: null, motivo: 'compra' });
    peticion.flush(null);
    await registrada;
  });

  it('deberia registrar un ajuste y un traspaso en sus recursos', async () => {
    const { adaptador, http } = crear();
    const ajuste = adaptador.registrarAjuste('i-1', { bodegaId: 'b-1', cantidad: 1, positivo: false, motivo: ' merma ' });
    const peticionAjuste = await esperarPeticion(http, 'http://api/inventario/items/i-1/kardex/ajustes');
    expect(peticionAjuste.request.body).toEqual({ bodegaId: 'b-1', cantidad: 1, positivo: false, motivo: 'merma' });
    peticionAjuste.flush(null);
    await ajuste;

    const traspaso = adaptador.registrarTraspaso('i-1', { bodegaOrigenId: 'b-1', bodegaDestinoId: 'b-2', cantidad: 3, motivo: '' });
    const peticionTraspaso = await esperarPeticion(http, 'http://api/inventario/items/i-1/kardex/traspasos');
    expect(peticionTraspaso.request.body).toEqual({ bodegaOrigenId: 'b-1', bodegaDestinoId: 'b-2', cantidad: 3, motivo: null });
    peticionTraspaso.flush(null);
    await traspaso;
  });
});
