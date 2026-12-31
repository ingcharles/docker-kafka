import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interceptorErrores } from '../interceptores/interceptores';
import { ServicioTokenPlataforma } from '../token-plataforma/servicio-token-plataforma';
import { RepositorioSuscripcionesHttp } from './repositorio-suscripciones-http';

const BASE = 'http://api/comprobantes-service/v1/suscripciones';

function crear() {
  TestBed.configureTestingModule({
    providers: [
      RepositorioSuscripcionesHttp,
      provideHttpClient(withInterceptors([interceptorErrores])),
      provideHttpClientTesting(),
      { provide: ServicioTokenPlataforma, useValue: { obtenerCabeceras: async () => ({ Authorization: 'Bearer plataforma' }) } },
    ],
  });
  return { repositorio: TestBed.inject(RepositorioSuscripcionesHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración y el token antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioSuscripcionesHttp', () => {
  beforeAll(() => {
    const configuracion = { apiCatalogosUrl: 'http://api/comprobantes-service/v1/catalogos' };
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(configuracion)));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia enviar vacio como nulo al crear para toda la empresa', async () => {
    const { repositorio, http } = crear();
    const creada = repositorio.crear({ ruc: '1790012345001', establecimiento: '', planCodigo: 'PYME', compradorRazonSocial: 'Cliente', compradorDireccion: '  ', compradorCorreo: '' });

    const peticion = await esperarPeticion(http, BASE);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.headers.get('Authorization')).toBe('Bearer plataforma');
    expect(peticion.request.body).toMatchObject({ establecimiento: null, compradorDireccion: null, compradorCorreo: null });
    peticion.flush({});
    await creada;
  });

  it('deberia convertir los importes del pago y dejar la fecha vacia como nula', async () => {
    const { repositorio, http } = crear();
    const pagado = repositorio.registrarPago('s-1', { formaPago: '20', valor: '10,50', valorRetenido: '', referencia: ' ', pagadoEn: '' });

    const peticion = await esperarPeticion(http, `${BASE}/s-1/pagos`);
    expect(peticion.request.body).toEqual({ formaPago: '20', valor: 10.5, valorRetenido: 0, referencia: null, pagadoEn: null });
    peticion.flush({});
    await pagado;
  });

  it('deberia pedir los establecimientos de la empresa', async () => {
    const { repositorio, http } = crear();
    const pedidos = repositorio.listarEstablecimientos('1790012345001');

    const peticion = await esperarPeticion(http, `${BASE}/establecimientos`);
    expect(peticion.request.params.get('ruc')).toBe('1790012345001');
    peticion.flush(['001']);
    expect(await pedidos).toEqual(['001']);
  });

  it('deberia dar null cuando todavia no hay empresa emisora', async () => {
    const { repositorio, http } = crear();
    const emisor = repositorio.obtenerEmisor();

    (await esperarPeticion(http, `${BASE}/emisor`)).flush({ codigo: 'COMP-404-960' }, { status: 404, statusText: 'Not Found' });
    expect(await emisor).toBeNull();
  });

  it('deberia propagar otro error al pedir la empresa emisora', async () => {
    const { repositorio, http } = crear();
    const emisor = repositorio.obtenerEmisor();

    (await esperarPeticion(http, `${BASE}/emisor`)).flush({}, { status: 500, statusText: 'Error' });
    await expect(emisor).rejects.toThrow();
  });
});
