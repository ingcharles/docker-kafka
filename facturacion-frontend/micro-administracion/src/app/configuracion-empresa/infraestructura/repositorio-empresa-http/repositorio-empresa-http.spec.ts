import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interceptorErrores } from '../../../compartido/ui/nucleo/interceptores';
import { RepositorioEmpresaHttp } from './repositorio-empresa-http';

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioEmpresaHttp, provideHttpClient(withInterceptors([interceptorErrores])), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioEmpresaHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioEmpresaHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia dar la primera empresa de la lista o null', async () => {
    const { adaptador, http } = crear();
    const activa = adaptador.obtenerActiva();
    (await esperarPeticion(http, 'http://api/empresas')).flush({ items: [] });

    expect(await activa).toBeNull();
  });

  it('deberia enviar los textos vacios como nulos al actualizar', async () => {
    const { adaptador, http } = crear();
    const actualizada = adaptador.actualizar('e-1', { razonSocial: 'Uno', nombreComercial: '' } as never);

    const peticion = await esperarPeticion(http, 'http://api/empresas/e-1');
    expect(peticion.request.body).toEqual({ razonSocial: 'Uno', nombreComercial: null });
    peticion.flush(null);
    await actualizada;
  });

  it('deberia leer los colores de la lista de ajustes dejando vacio lo que falta', async () => {
    const { adaptador, http } = crear();
    const colores = adaptador.obtenerColores('e-1');

    (await esperarPeticion(http, 'http://api/empresas/e-1/configuracion')).flush({ items: [{ clave: 'empresa.color1', valor: '#112233' }] });

    expect(await colores).toEqual({ ride: '#112233', interfaz: '', anchoTicket: '' });
  });

  it('deberia crear el ajuste cuando todavia no existe', async () => {
    const { adaptador, http } = crear();
    const url = 'http://api/empresas/e-1/configuracion/empresa.ancho_ticket';
    const guardado = adaptador.guardarAnchoTicket('e-1', '80');

    (await esperarPeticion(http, url)).flush({}, { status: 404, statusText: 'Not Found' });
    const alta = await esperarPeticion(http, url);
    expect(alta.request.method).toBe('POST');
    alta.flush(null);
    await guardado;
  });

  it('deberia borrar el ajuste con valor vacio aunque ya no exista', async () => {
    const { adaptador, http } = crear();
    const guardado = adaptador.guardarColorRide('e-1', '');

    const peticion = await esperarPeticion(http, 'http://api/empresas/e-1/configuracion/empresa.color1');
    expect(peticion.request.method).toBe('DELETE');
    peticion.flush({}, { status: 404, statusText: 'Not Found' });

    await expect(guardado).resolves.toBeUndefined();
  });
});
