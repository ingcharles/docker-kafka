import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BusquedaFacturasHttp } from './busqueda-facturas-http';

function crear() {
  TestBed.configureTestingModule({ providers: [BusquedaFacturasHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(BusquedaFacturasHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('BusquedaFacturasHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  const FILA = {
    id: 'f-1', estado: 'AUTORIZADO', establecimiento: '001', puntoEmision: '001', secuencial: '000000007', fechaEmision: '2026-12-30T15:00:00Z',
    numeroAutorizacion: '123', compradorTipoIdentificacion: '05', compradorIdentificacion: '1710034065', compradorRazonSocial: 'Ana', importeTotal: 10,
  };

  it('deberia buscar por numero y por identificacion sin repetir facturas', async () => {
    const { adaptador, http } = crear();
    const buscadas = adaptador.buscar('1710034065');

    const peticiones = await vi.waitFor(() => {
      const halladas = http.match((peticion) => peticion.url === 'http://api/c/comprobantes');
      expect(halladas).toHaveLength(2);
      return halladas;
    });
    peticiones.forEach((peticion) => peticion.flush({ items: [FILA] }));

    expect(await buscadas).toMatchObject([{ id: 'f-1', numero: '001-001-000000007', direccion: '', correo: '' }]);
  });

  it('deberia dar las lineas de una factura o ninguna', async () => {
    const { adaptador, http } = crear();
    const lineas = adaptador.obtenerLineas('f-1');

    (await esperarPeticion(http, 'http://api/c/comprobantes/f-1')).flush({});

    expect(await lineas).toEqual([]);
  });
});
