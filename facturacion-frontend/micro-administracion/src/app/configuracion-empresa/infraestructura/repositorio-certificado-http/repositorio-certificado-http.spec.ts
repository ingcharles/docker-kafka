import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interceptorErrores } from '../../../compartido/ui/nucleo/interceptores';
import { RepositorioCertificadoHttp } from './repositorio-certificado-http';

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioCertificadoHttp, provideHttpClient(withInterceptors([interceptorErrores])), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioCertificadoHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioCertificadoHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia dar null cuando la empresa no tiene certificado', async () => {
    const { adaptador, http } = crear();
    const obtenido = adaptador.obtener('e-1');

    (await esperarPeticion(http, 'http://api/empresas/e-1/certificado')).flush({}, { status: 404, statusText: 'Not Found' });

    expect(await obtenido).toBeNull();
  });

  it('deberia propagar un error distinto de no encontrado', async () => {
    const { adaptador, http } = crear();
    const obtenido = adaptador.obtener('e-1');

    (await esperarPeticion(http, 'http://api/empresas/e-1/certificado')).flush({}, { status: 500, statusText: 'Error' });

    await expect(obtenido).rejects.toThrow();
  });

  it('deberia subir el certificado y el logo como formulario y poder quitarlos', async () => {
    const { adaptador, http } = crear();
    const subido = adaptador.subir('e-1', new File(['x'], 'firma.p12'), 'clave');
    const certificado = await esperarPeticion(http, 'http://api/empresas/e-1/certificado');
    expect((certificado.request.body as FormData).get('contrasena')).toBe('clave');
    certificado.flush(null);
    await subido;

    const logo = adaptador.subirLogo('e-1', new File(['x'], 'logo.png'));
    const alta = await esperarPeticion(http, 'http://api/empresas/e-1/logo');
    expect((alta.request.body as FormData).get('archivo')).toBeInstanceOf(File);
    alta.flush(null);
    await logo;

    const revocado = adaptador.revocar('e-1');
    (await esperarPeticion(http, 'http://api/empresas/e-1/certificado')).flush(null);
    await revocado;

    const eliminado = adaptador.eliminarLogo('e-1');
    const baja = await esperarPeticion(http, 'http://api/empresas/e-1/logo');
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
    await eliminado;
  });
});
