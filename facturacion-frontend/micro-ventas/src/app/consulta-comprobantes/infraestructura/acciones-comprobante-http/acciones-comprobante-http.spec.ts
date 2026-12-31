import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AccionesComprobanteHttp } from './acciones-comprobante-http';

function crear() {
  TestBed.configureTestingModule({ providers: [AccionesComprobanteHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(AccionesComprobanteHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('AccionesComprobanteHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia enviar cada accion al servicio que la resuelve', async () => {
    const { adaptador, http } = crear();
    for (const [accion, url] of [
      [() => adaptador.reenviarCorreo('a/b'), 'http://api/c/comprobantes/a%2Fb/reenviar-correo'],
      [() => adaptador.reintentar('c-1'), 'http://api/sagas/c-1/retry'],
      [() => adaptador.reabrirConsulta('c-1'), 'http://api/sri/envios/comprobante/c-1/reabrir-consulta'],
    ] as const) {
      const hecha = accion();
      const peticion = await esperarPeticion(http, url);
      expect(peticion.request.method).toBe('POST');
      peticion.flush(null);
      await hecha;
    }
  });

  it('deberia consultar y anular dejando nula la fecha vacia', async () => {
    const { adaptador, http } = crear();
    const condicion = adaptador.consultarAnulacion('c-1');
    (await esperarPeticion(http, 'http://api/c/comprobantes/c-1/anulacion')).flush({ anulable: true });
    expect(await condicion).toEqual({ anulable: true });

    const anulado = adaptador.anular('c-1', { motivo: ' error ', fechaAnulacion: '', aceptadaPorReceptor: false });
    const peticion = await esperarPeticion(http, 'http://api/c/comprobantes/c-1/anulacion');
    expect(peticion.request.body).toEqual({ motivo: 'error', fechaAnulacion: null, aceptadaPorReceptor: false });
    peticion.flush(null);
    await anulado;
  });

  it('deberia reenviar los correos fallidos y devolver cuantos pidio', async () => {
    const { adaptador, http } = crear();
    const reenviados = adaptador.reenviarCorreosFallidos(50);

    const peticion = await esperarPeticion(http, 'http://api/sagas/reenviar-notificaciones');
    expect(peticion.request.params.get('limite')).toBe('50');
    peticion.flush({ solicitados: 2 });

    expect(await reenviados).toBe(2);
  });
});
