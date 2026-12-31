import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AccionesSagasHttp } from './acciones-sagas-http';

const BASE = 'http://api/sagas';

function crear() {
  TestBed.configureTestingModule({ providers: [AccionesSagasHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { acciones: TestBed.inject(AccionesSagasHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('AccionesSagasHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiSagasUrl: BASE })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia reintentar el comprobante escapando su id', async () => {
    const { acciones, http } = crear();
    const reintentado = acciones.reintentar('a/b');

    const peticion = await esperarPeticion(http, `${BASE}/a%2Fb/retry`);
    expect(peticion.request.method).toBe('POST');
    peticion.flush(null);
    await reintentado;
  });

  it('deberia reenviar los correos fallidos con el limite y devolver cuantos pidio', async () => {
    const { acciones, http } = crear();
    const reenviados = acciones.reenviarCorreosFallidos(25);

    const peticion = await esperarPeticion(http, `${BASE}/reenviar-notificaciones`);
    expect(peticion.request.params.get('limite')).toBe('25');
    peticion.flush({ solicitados: 3 });

    expect(await reenviados).toBe(3);
  });
});
