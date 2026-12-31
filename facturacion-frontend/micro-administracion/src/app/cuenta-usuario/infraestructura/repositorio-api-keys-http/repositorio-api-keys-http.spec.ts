import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RepositorioApiKeysHttp } from './repositorio-api-keys-http';

const PAGINA = { items: [], page: 0, limit: 20, total: 0, totalPages: 0 };

function crear() {
  TestBed.configureTestingModule({ providers: [RepositorioApiKeysHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(RepositorioApiKeysHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('RepositorioApiKeysHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiCatalogosUrl: 'http://api/comprobantes', apiIdentidadUrl: 'http://api/identidad', apiEmpresasUrl: 'http://api/empresas', apiNotificacionesUrl: 'http://api/notificacion', apiUrl: 'http://api/identidad' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia listar, crear y revocar las api keys', async () => {
    const { adaptador, http } = crear();
    const listadas = adaptador.listar({ page: 0, limit: 20 }, { q: 'erp' } as never);
    const lectura = await esperarPeticion(http, 'http://api/identidad/api-keys');
    expect(lectura.request.params.get('q')).toBe('erp');
    lectura.flush(PAGINA);
    expect(await listadas).toEqual(PAGINA);

    const creada = adaptador.crear({ ruc: '1790012345001', nombre: 'erp' } as never);
    const alta = await esperarPeticion(http, 'http://api/identidad/api-keys');
    expect(alta.request.method).toBe('POST');
    alta.flush({ id: 'k-1', valor: 'token' });
    expect(await creada).toEqual({ id: 'k-1', valor: 'token' });

    const revocada = adaptador.revocar('k-1');
    const baja = await esperarPeticion(http, 'http://api/identidad/api-keys/k-1');
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
    await revocada;
  });
});
