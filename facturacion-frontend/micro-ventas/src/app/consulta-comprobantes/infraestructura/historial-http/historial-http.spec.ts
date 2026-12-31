import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interceptorErrores } from '../../../compartido/ui/nucleo/interceptores';
import { HistorialHttp } from './historial-http';

function crear() {
  TestBed.configureTestingModule({ providers: [HistorialHttp, provideHttpClient(withInterceptors([interceptorErrores])), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(HistorialHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('HistorialHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia reunir los tres servicios y dejar nulo el paso que aun no ocurre', async () => {
    const { adaptador, http } = crear();
    const historial = adaptador.obtener('c-1');

    (await esperarPeticion(http, 'http://api/sagas/c-1')).flush({ estado: 'INICIADA' });
    (await esperarPeticion(http, 'http://api/sri/envios/comprobante/c-1')).flush({}, { status: 404, statusText: 'Not Found' });
    (await esperarPeticion(http, 'http://api/n/notificaciones/comprobante/c-1')).flush({}, { status: 404, statusText: 'Not Found' });

    expect(await historial).toEqual({ saga: { estado: 'INICIADA' }, envio: null, notificacion: null });
  });
});
