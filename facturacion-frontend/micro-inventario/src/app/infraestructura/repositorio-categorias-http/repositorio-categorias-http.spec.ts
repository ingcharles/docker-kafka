import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioCategoriasHttp } from './repositorio-categorias-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioCategoriasHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioCategoriasHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioCategoriasHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/inventario', apiCatalogosUrl: 'http://api/comprobantes' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar las categorias', async () => {
    const { adaptador, http } = crear();
    const pedidas = adaptador.listar({ page: 0, limit: 20 }, {} as never);

    (await esperarPeticion(http, 'http://api/inventario/categorias')).flush(PAGINA);

    expect(await pedidas).toEqual(PAGINA);
  });

  it('deberia crear una raiz sin padre ni descripcion', async () => {
    const { adaptador, http } = crear();
    const creada = adaptador.crear({ nombre: ' Bebidas ', categoriaPadreId: '', descripcion: ' ', activa: true } as never);

    const peticion = await esperarPeticion(http, 'http://api/inventario/categorias');
    expect(peticion.request.body).toEqual({ nombre: 'Bebidas', categoriaPadreId: null, descripcion: null });
    peticion.flush(null);
    await creada;
  });

  it('deberia actualizar incluyendo el estado', async () => {
    const { adaptador, http } = crear();
    const actualizada = adaptador.actualizar('c-1', { nombre: 'Jugos', categoriaPadreId: 'p-1', descripcion: 'Frutas', activa: false });

    const peticion = await esperarPeticion(http, 'http://api/inventario/categorias/c-1');
    expect(peticion.request.body).toEqual({ nombre: 'Jugos', categoriaPadreId: 'p-1', descripcion: 'Frutas', activa: false });
    peticion.flush(null);
    await actualizada;
  });
});
