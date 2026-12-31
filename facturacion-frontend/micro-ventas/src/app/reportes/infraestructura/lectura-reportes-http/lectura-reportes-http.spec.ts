import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LecturaReportesHttp } from './lectura-reportes-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

const FILTROS = { desde: '2026-12-01', hasta: '2026-12-31', agrupar: 'DIA', tipo: '', establecimiento: '', puntoEmision: '' } as never;

function crear() {
  TestBed.configureTestingModule({ providers: [LecturaReportesHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(LecturaReportesHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('LecturaReportesHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir al servicio del reporte y desempaquetar la lista', async () => {
    const { adaptador, http } = crear();
    const definicion = { servicio: 'inventario', ruta: '/reportes/valoracion', listaEn: 'items', usaRango: false } as never;
    const listado = adaptador.listar(definicion, FILTROS, { page: 0, limit: 20 });

    (await esperarPeticion(http, 'http://api/i/reportes/valoracion')).flush({ items: PAGINA, valorTotal: 0 });

    expect(await listado).toEqual(PAGINA);
  });

  it('deberia dar el total solo cuando el reporte lo tiene', async () => {
    const { adaptador, http } = crear();
    expect(await adaptador.obtenerTotal({ servicio: 'comprobantes', ruta: '/reportes/x' } as never, FILTROS)).toBeNull();

    const definicion = { servicio: 'inventario', ruta: '/reportes/valoracion', etiquetaTotal: 'Total', usaRango: true } as never;
    const total = adaptador.obtenerTotal(definicion, FILTROS);
    const peticion = await esperarPeticion(http, 'http://api/i/reportes/valoracion');
    expect(peticion.request.params.get('desde')).toBe('2026-12-01');
    expect(peticion.request.params.get('limit')).toBe('1');
    peticion.flush({ valorTotal: '12.50' });

    expect(await total).toBe(12.5);
  });
});
