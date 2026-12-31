import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LecturaSedesHttp } from './lectura-sedes-http';

function crear() {
  TestBed.configureTestingModule({ providers: [LecturaSedesHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(LecturaSedesHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('LecturaSedesHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir las sedes activas de la empresa de la credencial', async () => {
    const { adaptador, http } = crear();
    const establecimientos = adaptador.listarEstablecimientos();
    (await esperarPeticion(http, 'http://api/e')).flush({ items: [{ id: 'e-1' }] });
    (await esperarPeticion(http, 'http://api/e/e-1/establecimientos')).flush({ items: [{ id: 'a', activo: true }, { id: 'b', activo: false }], page: 0, limit: 200, total: 1, totalPages: 1 });
    expect(await establecimientos).toEqual([{ id: 'a', activo: true }]);

    const puntos = adaptador.listarPuntos('a');
    (await esperarPeticion(http, 'http://api/e')).flush({ items: [{ id: 'e-1' }] });
    (await esperarPeticion(http, 'http://api/e/e-1/establecimientos/a/puntos-emision')).flush({ items: [{ id: 'a', activo: true }, { id: 'b', activo: false }], page: 0, limit: 200, total: 1, totalPages: 1 });
    expect(await puntos).toHaveLength(1);
  });

  it('deberia fallar si no hay empresa activa', async () => {
    const { adaptador, http } = crear();
    const establecimientos = adaptador.listarEstablecimientos();
    (await esperarPeticion(http, 'http://api/e')).flush({ items: [] });

    await expect(establecimientos).rejects.toThrow('empresa activa');
  });
});
