import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioMenuHttp } from './repositorio-menu-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioMenuHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioMenuHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioMenuHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar modulos y opciones cada uno en su recurso', async () => {
    const { adaptador, http } = crear();
    const modulos = adaptador.listarModulos({ page: 0, limit: 20 }, {} as never);
    (await esperarPeticion(http, 'http://api/identidad/accesos/modulos')).flush(PAGINA);
    expect(await modulos).toEqual(PAGINA);

    const opciones = adaptador.listarOpciones({ page: 0, limit: 20 }, { modulo: 'ventas' } as never);
    const peticion = await esperarPeticion(http, 'http://api/identidad/accesos/opciones-menu');
    expect(peticion.request.params.get('modulo')).toBe('ventas');
    peticion.flush(PAGINA);
    await opciones;
  });

  it('deberia mandar como nulo el icono vacio al crear y actualizar un modulo', async () => {
    const { adaptador, http } = crear();
    const creado = adaptador.crearModulo({ codigo: 'ventas', etiqueta: 'Ventas', icono: '' } as never);
    const alta = await esperarPeticion(http, 'http://api/identidad/accesos/modulos');
    expect(alta.request.body).toEqual({ codigo: 'ventas', etiqueta: 'Ventas', icono: null });
    alta.flush(null);
    await creado;

    const actualizado = adaptador.actualizarModulo('ventas', { etiqueta: 'Ventas', icono: '' } as never);
    const cambio = await esperarPeticion(http, 'http://api/identidad/accesos/modulos/ventas');
    expect(cambio.request.method).toBe('PUT');
    expect(cambio.request.body).toEqual({ etiqueta: 'Ventas', icono: null });
    cambio.flush(null);
    await actualizado;
  });

  it('deberia crear, actualizar y eliminar una opcion escapando su codigo', async () => {
    const { adaptador, http } = crear();
    const creada = adaptador.crearOpcion({ codigo: 'a b', etiqueta: 'A', ruta: '' } as never);
    const alta = await esperarPeticion(http, 'http://api/identidad/accesos/opciones-menu');
    expect(alta.request.body).toEqual({ codigo: 'a b', etiqueta: 'A', ruta: null });
    alta.flush(null);
    await creada;

    const actualizada = adaptador.actualizarOpcion('a b', { etiqueta: 'B' } as never);
    (await esperarPeticion(http, 'http://api/identidad/accesos/opciones-menu/a%20b')).flush(null);
    await actualizada;

    const eliminada = adaptador.eliminarOpcion('a b');
    const baja = await esperarPeticion(http, 'http://api/identidad/accesos/opciones-menu/a%20b');
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
    await eliminada;
  });

  it('deberia eliminar un modulo', async () => {
    const { adaptador, http } = crear();
    const eliminado = adaptador.eliminarModulo('ventas');

    const peticion = await esperarPeticion(http, 'http://api/identidad/accesos/modulos/ventas');
    expect(peticion.request.method).toBe('DELETE');
    peticion.flush(null);
    await eliminado;
  });
});
