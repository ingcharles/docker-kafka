import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ServicioTokenPlataforma } from '../token-plataforma/servicio-token-plataforma';
import { RepositorioEmpresasHttp } from './repositorio-empresas-http';

const TOKEN = { obtenerCabeceras: async () => ({ Authorization: 'Bearer plataforma' }) };
const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioEmpresasHttp, { provide: ServicioTokenPlataforma, useValue: TOKEN }, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioEmpresasHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioEmpresasHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar las registradas con el token de plataforma', async () => {
    const { adaptador, http } = crear();
    const pedidas = adaptador.listar({ page: 0, limit: 20 });

    const peticion = await esperarPeticion(http, 'http://api/empresas/registradas');
    expect(peticion.request.headers.get('Authorization')).toBe('Bearer plataforma');
    peticion.flush(PAGINA);

    expect(await pedidas).toEqual(PAGINA);
  });

  it('deberia crear con el nombre comercial vacio como nulo', async () => {
    const { adaptador, http } = crear();
    const creada = adaptador.crear({ ruc: '1790012345001', razonSocial: 'Uno', nombreComercial: '  ' } as never);

    const peticion = await esperarPeticion(http, 'http://api/empresas');
    expect(peticion.request.body).toEqual({ ruc: '1790012345001', razonSocial: 'Uno', nombreComercial: null });
    peticion.flush(null);
    await creada;
  });

  it('deberia actualizar sin enviar el id ni el ruc en el cuerpo', async () => {
    const { adaptador, http } = crear();
    const actualizada = adaptador.actualizar({ id: 'e-1', ruc: '1790012345001', razonSocial: 'Dos', nombreComercial: ' Tienda ' } as never);

    const peticion = await esperarPeticion(http, 'http://api/empresas/registradas/e-1');
    expect(peticion.request.body).toEqual({ razonSocial: 'Dos', nombreComercial: 'Tienda' });
    peticion.flush(null);
    await actualizada;
  });
});
