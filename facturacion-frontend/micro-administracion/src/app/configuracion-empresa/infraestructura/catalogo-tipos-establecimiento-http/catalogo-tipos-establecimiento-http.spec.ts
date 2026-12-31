import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { CatalogoTiposEstablecimientoHttp } from './catalogo-tipos-establecimiento-http';

function crear() {
  TestBed.configureTestingModule({ providers: [CatalogoTiposEstablecimientoHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(CatalogoTiposEstablecimientoHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('CatalogoTiposEstablecimientoHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar los activos de su catalogo como valor y texto', async () => {
    const { adaptador, http } = crear();
    const pedidos = adaptador.listar();

    const peticion = await esperarPeticion(http, 'http://api/comprobantes/catalogos/tipo_establecimiento');
    expect(peticion.request.params.get('activo')).toBe('true');
    peticion.flush({ items: [{ codigo: 'A', descripcion: 'Uno' }], page: 0, limit: 200, total: 1, totalPages: 1 });

    expect(await pedidos).toEqual([{ valor: 'A', texto: 'Uno' }]);
  });
});
