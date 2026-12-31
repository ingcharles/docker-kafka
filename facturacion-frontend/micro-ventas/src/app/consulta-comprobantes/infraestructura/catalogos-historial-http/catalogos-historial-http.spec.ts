import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { CatalogosHistorialHttp } from './catalogos-historial-http';

function crear() {
  TestBed.configureTestingModule({ providers: [CatalogosHistorialHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(CatalogosHistorialHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('CatalogosHistorialHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir cada catalogo del historial por su nombre', async () => {
    const { adaptador, http } = crear();
    for (const [pedir, catalogo] of [
      [() => adaptador.listarPasos(), 'paso_saga'],
      [() => adaptador.listarEstadosPaso(), 'estado_paso_saga'],
      [() => adaptador.listarEstadosEnvio(), 'estado_envio_sri'],
      [() => adaptador.listarEstadosCorreo(), 'estado_correo'],
    ] as const) {
      const pedidos = pedir();
      (await esperarPeticion(http, 'http://api/c/catalogos/' + catalogo)).flush({ items: [{ codigo: 'A', descripcion: 'Uno' }], page: 0, limit: 200, total: 1, totalPages: 1 });
      expect(await pedidos).toEqual([{ valor: 'A', texto: 'Uno' }]);
    }
  });
});
