import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { EmisionRetencionHttp } from './emision-retencion-http';

const EMISOR = { ruc: '1790012345001', razonSocial: 'Emisor', ambiente: '1' };
const PUNTO = { establecimiento: { codigo: '001', direccion: 'Av. 1' }, puntoEmision: { codigo: '002' } };
const COMPRADOR = { tipoIdentificacion: '05', identificacion: ' 1710034065 ', razonSocial: ' Ana ', direccion: ' ', correo: '' };
const CREADO = { id: 'c-1', establecimiento: '001', puntoEmision: '002', secuencial: '000000001', estado: 'RECIBIDO', importeTotal: '2.30' };

function crear() {
  TestBed.configureTestingModule({ providers: [EmisionRetencionHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(EmisionRetencionHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('EmisionRetencionHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia publicar en su recurso con la clave de idempotencia y el cuerpo normalizado', async () => {
    const { adaptador, http } = crear();
    const emitido = adaptador.emitir({ emisor: EMISOR, puntoVenta: PUNTO, borrador: {
      sujeto: COMPRADOR, periodoFiscal: ' 12/2026 ', parteRelacionada: false, adicionales: [],
      documentos: [{
        codigoSustento: '01', tipoDocumento: '01', numero: ' 001-001-000000009 ', fecha: '2026-12-01', totalSinImpuestos: 100, importeTotal: 115,
        impuestos: [{ impuestoCodigo: '2', codigoPorcentaje: '4', base: 100, tarifa: 15 }],
        retenciones: [{ impuestoCodigo: '2', codigoRetencion: ' 1 ', base: 15, porcentaje: 30 }],
      }],
    } } as never, 'clave-1');

    const peticion = await esperarPeticion(http, 'http://api/c/retenciones');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.headers.get('Idempotency-Key')).toBe('clave-1');
    expect(peticion.request.body.empresa).toMatchObject({ ruc: '1790012345001', establecimiento: '001', puntoEmision: '002', direccionEstablecimiento: 'Av. 1' });
    expect(peticion.request.body).toMatchObject({
      sujetoRetenidoIdentificacion: '1710034065', periodoFiscal: '12/2026', parteRelacionada: 'NO',
      documentosSustento: [{
        docSustentoNumero: '001001000000009', docSustentoFecha: '01/12/2026', pagoLocExt: '01',
        impuestos: [{ baseImponible: 100, tarifa: 15, valor: 15 }], retenciones: [{ codigoRetencion: '1', valorRetenido: 4.5 }],
      }],
    });
    peticion.flush(CREADO);

    expect(await emitido).toEqual({ id: 'c-1', numero: '001-002-000000001', estado: 'RECIBIDO', importeTotal: 2.3, repetida: false });
  });
});
