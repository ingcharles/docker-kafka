import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioPerfilHttp } from './repositorio-perfil-http';

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioPerfilHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioPerfilHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioPerfilHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia leer y actualizar el perfil y cambiar la contrasena', async () => {
    const { adaptador, http } = crear();
    const leido = adaptador.obtener();
    (await esperarPeticion(http, 'http://api/identidad/usuarios/me')).flush({ nombres: 'Ana' });
    expect(await leido).toEqual({ nombres: 'Ana' });

    const actualizado = adaptador.actualizar({ nombres: 'Eva' } as never);
    const cambio = await esperarPeticion(http, 'http://api/identidad/usuarios/me');
    expect(cambio.request.method).toBe('PATCH');
    cambio.flush(null);
    await actualizado;

    const cambiada = adaptador.cambiarContrasena({ passwordActual: 'a', passwordNueva: 'b' } as never);
    const peticion = await esperarPeticion(http, 'http://api/identidad/usuarios/me/password');
    expect(peticion.request.method).toBe('PATCH');
    peticion.flush(null);
    await cambiada;
  });
});
