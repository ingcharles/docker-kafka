import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interceptorErrores } from '../../../compartido/ui/nucleo/interceptores';
import { RepositorioPlantillasHttp } from './repositorio-plantillas-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

const DATOS = { asunto: 'Hola', cuerpoHtml: '<p>x</p>', cuerpoTexto: '', activa: true };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioPlantillasHttp, provideHttpClient(withInterceptors([interceptorErrores])), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioPlantillasHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioPlantillasHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar las plantillas, su historial y las variables', async () => {
    const { adaptador, http } = crear();
    const listadas = adaptador.listar({ page: 0, limit: 20 });
    (await esperarPeticion(http, 'http://api/notificacion/plantillas-correo')).flush(PAGINA);
    expect(await listadas).toEqual(PAGINA);

    const historial = adaptador.listarHistorial('01' as never, { page: 0, limit: 20 });
    (await esperarPeticion(http, 'http://api/notificacion/plantillas-correo/01/historial')).flush(PAGINA);
    await historial;

    const variables = adaptador.listarVariables();
    (await esperarPeticion(http, 'http://api/notificacion/plantillas-correo/variables')).flush([]);
    expect(await variables).toEqual([]);
  });

  it('deberia dar null cuando no hay plantilla propia del tipo', async () => {
    const { adaptador, http } = crear();
    const obtenida = adaptador.obtener('01' as never);

    (await esperarPeticion(http, 'http://api/notificacion/plantillas-correo/01')).flush({}, { status: 404, statusText: 'Not Found' });

    expect(await obtenida).toBeNull();
  });

  it('deberia completar la plantilla por defecto como activa y sin texto nulo', async () => {
    const { adaptador, http } = crear();
    const obtenida = adaptador.obtenerPorDefecto('01' as never);

    (await esperarPeticion(http, 'http://api/notificacion/plantillas-correo/por-defecto/01')).flush({ asunto: 'Hola', cuerpoHtml: '<p>x</p>', cuerpoTexto: null });

    expect(await obtenida).toEqual(DATOS);
  });

  it('deberia enviar el texto vacio como nulo en la vista previa y al guardar', async () => {
    const { adaptador, http } = crear();
    const vista = adaptador.armarVistaPrevia('01' as never, DATOS);
    const previa = await esperarPeticion(http, 'http://api/notificacion/plantillas-correo/vista-previa');
    expect(previa.request.body).toEqual({ tipoComprobante: '01', asunto: 'Hola', cuerpoHtml: '<p>x</p>', cuerpoTexto: null });
    previa.flush({});
    await vista;

    const guardada = adaptador.guardar('01' as never, DATOS);
    const cambio = await esperarPeticion(http, 'http://api/notificacion/plantillas-correo/01');
    expect(cambio.request.body).toEqual({ asunto: 'Hola', cuerpoHtml: '<p>x</p>', cuerpoTexto: null, activa: true });
    cambio.flush(null);
    await guardada;

    const eliminada = adaptador.eliminar('01' as never);
    const baja = await esperarPeticion(http, 'http://api/notificacion/plantillas-correo/01');
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
    await eliminada;
  });
});
