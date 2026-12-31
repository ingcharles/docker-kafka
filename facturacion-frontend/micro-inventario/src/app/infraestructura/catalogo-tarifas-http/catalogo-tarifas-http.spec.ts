import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { CatalogoTarifasHttp } from './catalogo-tarifas-http';

function crear() {
  TestBed.configureTestingModule({ providers: [CatalogoTarifasHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(CatalogoTarifasHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('CatalogoTarifasHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/inventario', apiCatalogosUrl: 'http://api/comprobantes' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir las tarifas vigentes y convertirlas al dominio', async () => {
    const { adaptador, http } = crear();
    const pedidas = adaptador.listarVigentes();

    const peticion = await esperarPeticion(http, 'http://api/comprobantes/catalogos/tarifa_impuesto');
    expect(peticion.request.params.get('vigentes')).toBe('true');
    peticion.flush({ items: [{ impuesto_codigo: '2', codigo_porcentaje: '4', descripcion: 'IVA 15%', tarifa: '15.00' }], page: 0, limit: 200, total: 1, totalPages: 1 });

    expect(await pedidas).toEqual([{ impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: 'IVA 15%', tarifa: 15 }]);
  });
});
