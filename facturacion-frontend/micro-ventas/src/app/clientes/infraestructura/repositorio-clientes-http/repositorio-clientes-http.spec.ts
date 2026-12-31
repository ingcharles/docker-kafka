import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioClientesHttp } from './repositorio-clientes-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioClientesHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioClientesHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioClientesHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  const DATOS = { tipoIdentificacion: '05', identificacion: ' 1710034065 ', razonSocial: ' Ana ', correo: ' ', direccion: '', telefono: ' 099 ' };

  it('deberia listar los clientes con los filtros', async () => {
    const { adaptador, http } = crear();
    const listados = adaptador.listar({ page: 0, limit: 20 }, { q: 'ana' } as never);

    const peticion = await esperarPeticion(http, 'http://api/c/clientes');
    expect(peticion.request.params.get('q')).toBe('ana');
    peticion.flush(PAGINA);

    expect(await listados).toEqual(PAGINA);
  });

  it('deberia crear recortando los textos y con la identificacion', async () => {
    const { adaptador, http } = crear();
    const creado = adaptador.crear(DATOS as never);

    const peticion = await esperarPeticion(http, 'http://api/c/clientes');
    expect(peticion.request.body).toEqual({ tipoIdentificacion: '05', razonSocial: 'Ana', correo: null, direccion: null, telefono: '099', identificacion: '1710034065' });
    peticion.flush(null);
    await creado;
  });

  it('deberia actualizar sin la identificacion y cambiar el estado aparte', async () => {
    const { adaptador, http } = crear();
    const actualizado = adaptador.actualizar('c-1', DATOS as never);
    const cambio = await esperarPeticion(http, 'http://api/c/clientes/c-1');
    expect(cambio.request.body.identificacion).toBeUndefined();
    cambio.flush(null);
    await actualizado;

    const desactivado = adaptador.cambiarEstado('c-1', false);
    const estado = await esperarPeticion(http, 'http://api/c/clientes/c-1/estado');
    expect(estado.request.body).toEqual({ activo: false });
    estado.flush(null);
    await desactivado;
  });
});
