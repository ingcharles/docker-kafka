import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interceptorErrores } from '../interceptores/interceptores';
import { ServicioTokenPlataforma } from '../token-plataforma/servicio-token-plataforma';
import { RepositorioCatalogosSriHttp } from './repositorio-catalogos-sri-http';

const BASE = 'http://api/comprobantes-service/v1/catalogos';
const COLUMNAS = [{ nombre: 'codigo', tipo: 'TEXTO', clave: true, requerido: true, maxLong: 2 }];

function crear() {
  TestBed.configureTestingModule({
    providers: [
      RepositorioCatalogosSriHttp,
      provideHttpClient(withInterceptors([interceptorErrores])),
      provideHttpClientTesting(),
      { provide: ServicioTokenPlataforma, useValue: { obtenerCabeceras: async () => ({ Authorization: 'Bearer plataforma' }) } },
    ],
  });
  return { repositorio: TestBed.inject(RepositorioCatalogosSriHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración y el token antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioCatalogosSriHttp', () => {
  beforeAll(() => {
    const configuracion = { apiCatalogosUrl: BASE };
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(configuracion)));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia pedir las columnas de un catalogo una sola vez', async () => {
    const { repositorio, http } = crear();
    const primera = repositorio.listarColumnas('plan');
    const segunda = repositorio.listarColumnas('plan');

    (await esperarPeticion(http, `${BASE}/plan/columnas`)).flush(COLUMNAS);

    expect(await primera).toEqual(COLUMNAS);
    expect(await segunda).toEqual(COLUMNAS);
    expect(await repositorio.listarColumnas('plan')).toEqual(COLUMNAS);
  });

  it('deberia volver a pedirlas despues de un fallo', async () => {
    const { repositorio, http } = crear();
    const fallida = repositorio.listarColumnas('plan');
    (await esperarPeticion(http, `${BASE}/plan/columnas`)).flush({}, { status: 500, statusText: 'Error' });
    await expect(fallida).rejects.toThrow();

    const repetida = repositorio.listarColumnas('plan');
    (await esperarPeticion(http, `${BASE}/plan/columnas`)).flush(COLUMNAS);

    expect(await repetida).toEqual(COLUMNAS);
  });
});
