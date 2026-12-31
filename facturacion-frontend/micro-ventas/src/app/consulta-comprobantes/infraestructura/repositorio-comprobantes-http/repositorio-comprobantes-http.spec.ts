import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interceptorErrores } from '../../../compartido/ui/nucleo/interceptores';
import { RepositorioComprobantesHttp } from './repositorio-comprobantes-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioComprobantesHttp, provideHttpClient(withInterceptors([interceptorErrores])), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioComprobantesHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioComprobantesHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  const BASE = 'http://api/c/comprobantes';

  it('deberia listar y dar null cuando el comprobante no existe', async () => {
    const { adaptador, http } = crear();
    const listados = adaptador.listar({ page: 0, limit: 20 }, { estado: 'AUTORIZADO' } as never);
    const peticion = await esperarPeticion(http, BASE);
    expect(peticion.request.params.get('estado')).toBe('AUTORIZADO');
    peticion.flush(PAGINA);
    expect(await listados).toEqual(PAGINA);

    const detalle = adaptador.obtener('c-1');
    (await esperarPeticion(http, BASE + '/c-1')).flush({}, { status: 404, statusText: 'Not Found' });
    expect(await detalle).toBeNull();
  });

  it('deberia usar el nombre que manda el servidor al descargar el XML', async () => {
    const { adaptador, http } = crear();
    const descarga = adaptador.descargarXml('c-1', 'AUTORIZADO' as never);

    const peticion = await esperarPeticion(http, BASE + '/c-1/xml');
    expect(peticion.request.params.get('tipo')).toBe('AUTORIZADO');
    peticion.flush(new Blob(['<x/>']), { headers: { 'Content-Disposition': 'attachment; filename="factura.xml"' } });

    expect((await descarga).nombre).toBe('factura.xml');
  });

  it('deberia poner un nombre por defecto al RIDE y al ticket', async () => {
    const { adaptador, http } = crear();
    const ride = adaptador.descargarRide('c-1');
    (await esperarPeticion(http, BASE + '/c-1/ride')).flush(new Blob(['pdf']));
    expect(await ride).toMatchObject({ nombre: 'comprobante-c-1.pdf', tipo: 'application/pdf' });

    const ticket = adaptador.descargarTicket('c-1');
    const peticion = await esperarPeticion(http, BASE + '/c-1/ticket');
    expect(peticion.request.params.get('formato')).toBe('texto');
    peticion.flush(new Blob(['t']));
    expect(await ticket).toMatchObject({ nombre: 'ticket-c-1.txt', tipo: 'text/plain' });
  });
});
