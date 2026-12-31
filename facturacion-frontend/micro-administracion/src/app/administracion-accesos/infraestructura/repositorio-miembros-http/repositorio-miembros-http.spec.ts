import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioMiembrosHttp } from './repositorio-miembros-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioMiembrosHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioMiembrosHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioMiembrosHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar los miembros con los filtros', async () => {
    const { adaptador, http } = crear();
    const listados = adaptador.listar('1790012345001', { page: 0, limit: 20 }, { q: 'ana' } as never);

    const peticion = await esperarPeticion(http, 'http://api/identidad/empresas/1790012345001/usuarios');
    expect(peticion.request.params.get('q')).toBe('ana');
    peticion.flush(PAGINA);

    expect(await listados).toEqual(PAGINA);
  });

  it('deberia enviar como nulos los nombres y el alcance vacios al agregar', async () => {
    const { adaptador, http } = crear();
    const agregado = adaptador.agregar('1790012345001', { email: 'a@b.com', nombres: '', apellidos: '', rol: 'EMISOR', alcance: { establecimiento: '', puntoEmision: '' } });

    const peticion = await esperarPeticion(http, 'http://api/identidad/empresas/1790012345001/usuarios');
    expect(peticion.request.body).toEqual({ email: 'a@b.com', nombres: null, apellidos: null, rol: 'EMISOR', establecimiento: null, puntoEmision: null });
    peticion.flush(null);
    await agregado;
  });

  it('deberia cambiar el acceso y revocar por persona', async () => {
    const { adaptador, http } = crear();
    const url = 'http://api/identidad/empresas/1790012345001/usuarios/u-1';
    const cambiado = adaptador.cambiarAcceso('1790012345001', 'u-1', 'ADMIN', { establecimiento: '001', puntoEmision: '' });
    const cambio = await esperarPeticion(http, url);
    expect(cambio.request.method).toBe('PATCH');
    expect(cambio.request.body).toEqual({ rol: 'ADMIN', establecimiento: '001', puntoEmision: null });
    cambio.flush(null);
    await cambiado;

    const revocado = adaptador.revocar('1790012345001', 'u-1');
    const baja = await esperarPeticion(http, url);
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
    await revocado;
  });
});
