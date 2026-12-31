import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { CatalogosSriHttp } from './catalogos-sri-http';

function crear() {
  TestBed.configureTestingModule({ providers: [CatalogosSriHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(CatalogosSriHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('CatalogosSriHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  async function responder(http: HttpTestingController, catalogo: string, fila: object): Promise<void> {
    const peticion = await esperarPeticion(http, 'http://api/c/catalogos/' + catalogo);
    expect(peticion.request.params.get('vigentes')).toBe('true');
    peticion.flush({ items: [fila], page: 0, limit: 200, total: 1, totalPages: 1 });
  }

  it('deberia convertir las tarifas y los codigos de retencion a numeros', async () => {
    const { adaptador, http } = crear();
    const tarifas = adaptador.listarTarifas();
    await responder(http, 'tarifa_impuesto', { impuesto_codigo: '2', codigo_porcentaje: '4', descripcion: 'IVA', tarifa: '15', tipo_tarifa: 'PORCENTAJE' });
    expect(await tarifas).toEqual([{ impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: 'IVA', tarifa: 15, tipoTarifa: 'PORCENTAJE' }]);

    const retenciones = adaptador.listarCodigosRetencion();
    await responder(http, 'retencion', { impuesto_codigo: '1', codigo: '312', descripcion: 'Bienes', porcentaje: '1.75', porcentaje_maximo: null });
    expect(await retenciones).toEqual([{ impuestoCodigo: '1', codigo: '312', descripcion: 'Bienes', porcentaje: 1.75, porcentajeMaximo: null }]);
  });

  it('deberia usar la leyenda como descripcion de los regimenes RIMPE', async () => {
    const { adaptador, http } = crear();
    const leyendas = adaptador.listarLeyendasRimpe();

    await responder(http, 'regimen_rimpe', { codigo: 'EMPRENDEDOR', leyenda: 'Contribuyente RIMPE' });

    expect(await leyendas).toEqual([{ codigo: 'EMPRENDEDOR', descripcion: 'Contribuyente RIMPE' }]);
  });

  it('deberia pedir cada lista de codigos a su catalogo', async () => {
    const { adaptador, http } = crear();
    for (const [pedir, catalogo] of [
      [() => adaptador.listarFormasPago(), 'forma_pago'],
      [() => adaptador.listarTiposIdentificacion(), 'tipo_identificacion'],
      [() => adaptador.listarImpuestosRetencion(), 'impuesto_retencion'],
      [() => adaptador.listarSustentos(), 'sustento_tributario'],
      [() => adaptador.listarTiposComprobante(), 'tipo_comprobante'],
    ] as const) {
      const pedidos = pedir();
      await responder(http, catalogo, { codigo: '01', descripcion: 'Uno', sobra: true });
      expect(await pedidos).toEqual([{ codigo: '01', descripcion: 'Uno' }]);
    }
  });
});
