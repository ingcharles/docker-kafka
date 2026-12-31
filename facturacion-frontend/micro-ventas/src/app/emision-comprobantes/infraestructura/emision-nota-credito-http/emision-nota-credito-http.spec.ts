import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { EmisionNotaCreditoHttp } from './emision-nota-credito-http';

const EMISOR = { ruc: '1790012345001', razonSocial: 'Emisor', ambiente: '1' };
const PUNTO = { establecimiento: { codigo: '001', direccion: 'Av. 1' }, puntoEmision: { codigo: '002' } };
const COMPRADOR = { tipoIdentificacion: '05', identificacion: ' 1710034065 ', razonSocial: ' Ana ', direccion: ' ', correo: '' };
const LINEA = {
  itemId: 'i-1', codigoPrincipal: ' A1 ', codigoAuxiliar: '', descripcion: ' Agua ', cantidad: 2, precioUnitario: 1,
  impuestos: [{ codigo: '2', codigoPorcentaje: '4', tipoTarifa: 'PORCENTAJE', tarifa: 15 }],
};
const CREADO = { id: 'c-1', establecimiento: '001', puntoEmision: '002', secuencial: '000000001', estado: 'RECIBIDO', importeTotal: '2.30' };

function crear() {
  TestBed.configureTestingModule({ providers: [EmisionNotaCreditoHttp, provideHttpClient(), provideHttpClientTesting()] });
  return { adaptador: TestBed.inject(EmisionNotaCreditoHttp), http: TestBed.inject(HttpTestingController) };
}

/** El adaptador espera la configuración antes de pedir. */
function esperarPeticion(http: HttpTestingController, url: string): Promise<TestRequest> {
  return vi.waitFor(() => http.expectOne((peticion) => peticion.url === url));
}

describe('EmisionNotaCreditoHttp', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ apiUrl: 'http://api/c', apiSagasUrl: 'http://api/sagas', apiSriUrl: 'http://api/sri', apiNotificacionesUrl: 'http://api/n', apiEmpresasUrl: 'http://api/e', apiInventarioUrl: 'http://api/i' })));
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deberia publicar en su recurso con la clave de idempotencia y el cuerpo normalizado', async () => {
    const { adaptador, http } = crear();
    const emitido = adaptador.emitir({ emisor: EMISOR, puntoVenta: PUNTO, borrador: { comprador: COMPRADOR, lineas: [LINEA], documento: { numero: ' 001-001-000000009 ', fecha: '2026-12-01', motivo: ' devolucion ' }, adicionales: [] } } as never, 'clave-1');

    const peticion = await esperarPeticion(http, 'http://api/c/notas-credito');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.headers.get('Idempotency-Key')).toBe('clave-1');
    expect(peticion.request.body.empresa).toMatchObject({ ruc: '1790012345001', establecimiento: '001', puntoEmision: '002', direccionEstablecimiento: 'Av. 1' });
    expect(peticion.request.body).toMatchObject({ docModificadoTipo: '01', docModificadoNumero: '001-001-000000009', docModificadoFecha: '01/12/2026', motivo: 'devolucion' });
    peticion.flush(CREADO);

    expect(await emitido).toEqual({ id: 'c-1', numero: '001-002-000000001', estado: 'RECIBIDO', importeTotal: 2.3, repetida: false });
  });
});
