import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioRolesHttp } from './repositorio-roles-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioRolesHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioRolesHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioRolesHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar los roles y los permisos de uno', async () => {
    const { adaptador, http } = crear();
    const roles = adaptador.listarRoles({ page: 0, limit: 20 });
    (await esperarPeticion(http, 'http://api/identidad/accesos/roles')).flush(PAGINA);
    expect(await roles).toEqual(PAGINA);

    const permisos = adaptador.listarPermisosDeRol('ADMIN', { page: 0, limit: 20 }, { q: 'ventas' } as never);
    const peticion = await esperarPeticion(http, 'http://api/identidad/accesos/roles/ADMIN/permisos');
    expect(peticion.request.params.get('q')).toBe('ventas');
    peticion.flush(PAGINA);
    await permisos;
  });

  it('deberia asignar con PUT y quitar con DELETE el permiso escapado', async () => {
    const { adaptador, http } = crear();
    const asignado = adaptador.asignarPermiso('ADMIN', 'ventas:*');
    const alta = await esperarPeticion(http, 'http://api/identidad/accesos/roles/ADMIN/permisos/ventas%3A*');
    expect(alta.request.method).toBe('PUT');
    alta.flush(null);
    await asignado;

    const quitado = adaptador.quitarPermiso('ADMIN', 'ventas:*');
    const baja = await esperarPeticion(http, 'http://api/identidad/accesos/roles/ADMIN/permisos/ventas%3A*');
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
    await quitado;
  });
});
