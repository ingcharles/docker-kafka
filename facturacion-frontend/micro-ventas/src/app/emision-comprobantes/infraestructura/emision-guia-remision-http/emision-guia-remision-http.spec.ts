import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { EmisionGuiaRemisionHttp } from './emision-guia-remision-http';

const EMISOR = { ruc: '1790012345001', razonSocial: 'Emisor', ambiente: '1' };
const PUNTO = { establecimiento: { codigo: '001', direccion: 'Av. 1' }, puntoEmision: { codigo: '002' } };
const CREADO = { id: 'c-1', establecimiento: '001', puntoEmision: '002', secuencial: '000000001', estado: 'RECIBIDO', importeTotal: '2.30' };

function crear() {
  TestBed.configureTestingModule({ providers: [EmisionGuiaRemisionHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(EmisionGuiaRemisionHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('EmisionGuiaRemisionHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia publicar en su recurso con la clave de idempotencia y el cuerpo normalizado', async () => {
    const { adaptador, http } = crear();
    const emitido = adaptador.emitir({ emisor: EMISOR, puntoVenta: PUNTO, borrador: {
      adicionales: [],
      transporte: { direccionPartida: ' Bodega ', razonSocial: ' Trans ', tipoIdentificacion: '04', identificacion: ' 1790012345001 ', fechaInicio: '2026-12-01', fechaFin: '2026-12-02', placa: ' ABC1234 ' },
      destinatarios: [{
        identificacion: '1710034065', razonSocial: 'Ana', direccion: 'Calle', motivoTraslado: 'venta', correo: '', documentoAduanero: '', codigoEstablecimientoDestino: '',
        ruta: '', tipoDocumentoSustento: '', numeroDocumentoSustento: '', autorizacionDocumentoSustento: '', fechaDocumentoSustento: '',
        detalles: [{ codigoPrincipal: 'A1', descripcion: 'Agua', cantidad: 2 }],
      }],
    } } as never, 'clave-1');

    const peticion = await esperarPeticion(http, 'http://api/c/guias-remision');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.headers.get('Idempotency-Key')).toBe('clave-1');
    expect(peticion.request.body.empresa).toMatchObject({ ruc: '1790012345001', establecimiento: '001', puntoEmision: '002', direccionEstablecimiento: 'Av. 1' });
    expect(peticion.request.body).toMatchObject({
      dirPartida: 'Bodega', transportistaRuc: '1790012345001', placa: 'ABC1234', fechaIniTransporte: '01/12/2026', fechaFinTransporte: '02/12/2026',
      destinatarios: [{ correo: null, codDocSustento: null, fechaEmisionDocSustento: null, detalles: [{ codigoPrincipal: 'A1', descripcion: 'Agua', cantidad: 2 }] }],
    });
    peticion.flush(CREADO);

    expect(await emitido).toEqual({ id: 'c-1', numero: '001-002-000000001', estado: 'RECIBIDO', importeTotal: 2.3, repetida: false });
  });
});
