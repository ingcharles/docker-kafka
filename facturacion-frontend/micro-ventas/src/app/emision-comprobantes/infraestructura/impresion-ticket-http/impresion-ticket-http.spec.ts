import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ImpresionTicketHttp } from './impresion-ticket-http';

function crear() {
  TestBed.configureTestingModule({ providers: [ImpresionTicketHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(ImpresionTicketHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('ImpresionTicketHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir el ticket como texto', async () => {
    const { adaptador, http } = crear();
    const impreso = adaptador.obtenerTexto('c-1');

    const peticion = await esperarPeticion(http, 'http://api/c/comprobantes/c-1/ticket');
    expect(peticion.request.params.get('formato')).toBe('texto');
    peticion.flush('TOTAL 2.30');

    expect((await impreso).texto).toBe('TOTAL 2.30');
  });
});
