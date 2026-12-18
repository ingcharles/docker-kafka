import { TestBed } from '@angular/core/testing';
import { ERROR_SIN_DOCUMENTOS } from '../../dominio/retencion/retencion';
import { CatalogosEnMemoria, ClientesEnMemoria, EmisionEnMemoria, EmisorEnMemoria, ItemsEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import type { SolicitudFactura } from '../interfaces/solicitud-factura';
import type { SolicitudRetencion } from '../interfaces/solicitud-retencion';
import { BUSQUEDA_CLIENTES, BUSQUEDA_ITEMS, CATALOGOS_SRI, EMISION_FACTURA, EMISION_RETENCION, LECTURA_EMISOR, SHELL } from '../puertos';
import { AVISO_RETENCION_EMITIDA, FachadaRetencion } from './fachada-retencion';

function crear() {
  const emision = new EmisionEnMemoria<SolicitudRetencion>();
  const factura = new EmisionEnMemoria<SolicitudFactura>();
  TestBed.configureTestingModule({
    providers: [
      FachadaRetencion,
      { provide: LECTURA_EMISOR, useValue: new EmisorEnMemoria() },
      { provide: CATALOGOS_SRI, useValue: new CatalogosEnMemoria() },
      { provide: BUSQUEDA_ITEMS, useValue: new ItemsEnMemoria() },
      { provide: BUSQUEDA_CLIENTES, useValue: new ClientesEnMemoria() },
      { provide: EMISION_FACTURA, useValue: factura },
      { provide: EMISION_RETENCION, useValue: emision },
      { provide: SHELL, useValue: new ShellEnMemoria(['emision-comprobantes:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaRetencion), emision, factura };
}

async function prepararRetencion() {
  const contexto = crear();
  const { fachada } = contexto;
  await fachada.cargar();
  await fachada.cargarPermisos();
  fachada.cambiarComprador({ tipoIdentificacion: '05', identificacion: '1710034065', razonSocial: 'Proveedor Prueba', direccion: '', correo: '' });
  fachada.agregarDocumento();
  const clave = fachada.documentos()[0].clave;
  fachada.cambiarDocumento({ clave, codigoSustento: '01', tipoDocumento: '01', numero: '001-001-000000123', fecha: '2026-12-10', totalSinImpuestos: 100, importeTotal: 115 });
  fachada.agregarImpuesto(clave);
  fachada.cambiarImpuesto(clave, { ...fachada.documentos()[0].impuestos[0], impuestoCodigo: '2', codigoPorcentaje: '4', base: 100 });
  fachada.agregarRetencion(clave);
  return { ...contexto, clave };
}

describe('FachadaRetencion', () => {
  it('deberia cargar los catálogos de retención y exigir al menos un documento', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(fachada.impuestosRetenidos().length).toBeGreaterThan(0);
    expect(fachada.codigosDe('2')).toHaveLength(2);
    expect(fachada.codigosDe('1')).toHaveLength(2);
    expect(fachada.sustentos().length).toBeGreaterThan(0);
    expect(fachada.tiposComprobante().length).toBeGreaterThan(0);
    fachada.cambiarComprador({ tipoIdentificacion: '05', identificacion: '1710034065', razonSocial: 'Proveedor Prueba', direccion: '', correo: '' });
    expect(fachada.validar()).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_SIN_DOCUMENTOS);
  });

  it('deberia calcular el valor retenido con el porcentaje del código elegido', async () => {
    const { fachada, clave } = await prepararRetencion();
    const retencion = fachada.documentos()[0].retenciones[0];
    fachada.cambiarRetencion(clave, { ...retencion, impuestoCodigo: '2' });
    expect(fachada.documentos()[0].retenciones[0].base).toBe(15);
    fachada.cambiarRetencion(clave, { ...fachada.documentos()[0].retenciones[0], codigoRetencion: '1' });
    expect(fachada.documentos()[0].retenciones[0].porcentaje).toBe(30);
    expect(fachada.totalRetenido()).toBe(4.5);
  });

  it('deberia emitir por su propio puerto con los documentos, impuestos y retenciones', async () => {
    const { fachada, emision, factura, clave } = await prepararRetencion();
    fachada.cambiarRetencion(clave, { ...fachada.documentos()[0].retenciones[0], impuestoCodigo: '1' });
    fachada.cambiarRetencion(clave, { ...fachada.documentos()[0].retenciones[0], codigoRetencion: '303', porcentaje: 10 });

    expect(await fachada.emitir()).toBe(true);

    expect(factura.solicitudes).toHaveLength(0);
    const [{ solicitud }] = emision.solicitudes;
    expect(solicitud.borrador.sujeto.razonSocial).toBe('Proveedor Prueba');
    expect(solicitud.borrador.documentos[0].impuestos[0].tarifa).toBe(15);
    expect(solicitud.borrador.documentos[0].retenciones[0]).toMatchObject({ codigoRetencion: '303', base: 100, porcentaje: 10 });
    expect(fachada.aviso()).toBe(AVISO_RETENCION_EMITIDA);

    fachada.nuevoComprobante();
    expect(fachada.documentos()).toEqual([]);
  });

  it('deberia agregar y quitar documentos, impuestos y retenciones', async () => {
    const { fachada, clave } = await prepararRetencion();
    fachada.quitarRetencion(clave, fachada.documentos()[0].retenciones[0].clave);
    fachada.quitarImpuesto(clave, fachada.documentos()[0].impuestos[0].clave);
    expect(fachada.documentos()[0].retenciones).toEqual([]);
    expect(fachada.documentos()[0].impuestos).toEqual([]);
    fachada.quitarDocumento(clave);
    expect(fachada.documentos()).toEqual([]);
    fachada.cambiarPeriodo('01/2027');
    fachada.cambiarParteRelacionada(true);
    expect(fachada.armarBorradorRetencion()).toMatchObject({ periodoFiscal: '01/2027', parteRelacionada: true });
  });
});
