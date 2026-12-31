import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LecturaTableroHttp } from './lectura-tablero-http';

function crear() {
  TestBed.configureTestingModule({ providers: [LecturaTableroHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(LecturaTableroHttp), http: TestBed.inject(HttpTestingController) };
}

describe('LecturaTableroHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  const BASE = 'http://api/c/reportes/';

  function responder(http: HttpTestingController, ruta: string, items: readonly object[]): void {
    http.match((peticion) => peticion.url === BASE + ruta).forEach((peticion) =>
      peticion.flush({ items, page: 0, limit: 200, total: items.length, totalPages: 1 }),
    );
  }

  it('deberia reunir los reportes, ordenar las ventas en el tiempo y sumar el periodo anterior', async () => {
    const { adaptador, http } = crear();
    const tablero = adaptador.obtener('2026-12-01', '2026-12-31', 'DIA' as never);

    await vi.waitFor(() => http.expectOne((peticion) => peticion.url === BASE + 'resumen').flush({ total: 1 }));
    const ventas = http.match((peticion) => peticion.url === BASE + 'ventas-netas');
    expect(ventas).toHaveLength(2);
    ventas.forEach((peticion) => peticion.flush({ items: [{ periodo: 'b', ventaNeta: 0.2 }, { periodo: 'a', ventaNeta: 0.1 }], page: 0, limit: 200, total: 2, totalPages: 1 }));
    responder(http, 'ventas-por-cliente', [{ razonSocial: 'Ana', importeTotal: 3 }]);
    responder(http, 'ventas-por-item', [{ descripcion: 'Agua', totalSinImpuestos: 2 }]);
    responder(http, 'ventas-por-forma-pago', [{ descripcion: 'Efectivo', total: 3 }]);
    responder(http, 'observados', [{ id: 'c-1', numero: '1', compradorRazonSocial: 'Ana', motivoRechazo: null, importeTotal: 3 }]);

    expect(await tablero).toMatchObject({
      ventas: [{ periodo: 'a' }, { periodo: 'b' }],
      ventaNetaAnterior: 0.3,
      clientes: [{ nombre: 'Ana', valor: 3 }],
      items: [{ nombre: 'Agua', valor: 2 }],
      formasPago: [{ nombre: 'Efectivo', valor: 3 }],
      observados: [{ id: 'c-1', comprador: 'Ana', motivo: null }],
      totalObservados: 1,
    });
  });
});
