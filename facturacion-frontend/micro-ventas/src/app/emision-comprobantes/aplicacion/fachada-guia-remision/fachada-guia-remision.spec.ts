import { TestBed } from '@angular/core/testing';
import { obtenerHoyEcuador } from '@facturacion-frontend/comun';
import { ERROR_SIN_DESTINATARIOS } from '../../dominio/guia-remision/guia-remision';
import { CatalogosEnMemoria, ClientesEnMemoria, EmisionEnMemoria, EmisorEnMemoria, ItemsEnMemoria, ShellEnMemoria, FacturasEnMemoria } from '../dobles-en-memoria';
import type { SolicitudFactura } from '../interfaces/solicitud-factura';
import type { SolicitudGuiaRemision } from '../interfaces/solicitud-guia-remision';
import { BUSQUEDA_CLIENTES, BUSQUEDA_ITEMS, CATALOGOS_SRI, BUSQUEDA_FACTURAS, EMISION_FACTURA, EMISION_GUIA_REMISION, LECTURA_EMISOR, SHELL } from '../puertos';
import { AVISO_GUIA_EMITIDA, FachadaGuiaRemision } from './fachada-guia-remision';

function crear() {
  const emision = new EmisionEnMemoria<SolicitudGuiaRemision>();
  const factura = new EmisionEnMemoria<SolicitudFactura>();
  TestBed.configureTestingModule({
    providers: [
      FachadaGuiaRemision,
      { provide: LECTURA_EMISOR, useValue: new EmisorEnMemoria() },
      { provide: CATALOGOS_SRI, useValue: new CatalogosEnMemoria() },
      { provide: BUSQUEDA_ITEMS, useValue: new ItemsEnMemoria() },
      { provide: BUSQUEDA_CLIENTES, useValue: new ClientesEnMemoria() },
      { provide: EMISION_FACTURA, useValue: factura },
      { provide: BUSQUEDA_FACTURAS, useValue: new FacturasEnMemoria([], [LINEA_FACTURADA]) },
      { provide: EMISION_GUIA_REMISION, useValue: emision },
      { provide: SHELL, useValue: new ShellEnMemoria(['emision-comprobantes:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaGuiaRemision), emision, factura };
}

async function prepararGuia() {
  const contexto = crear();
  const { fachada } = contexto;
  await fachada.cargar();
  await fachada.cargarPermisos();
  fachada.cambiarTransporte({ ...fachada.transporte(), razonSocial: 'Transportes Prueba', tipoIdentificacion: '05', identificacion: '1710034065', placa: 'ABC1234', direccionPartida: 'Av. Principal 1' });
  fachada.agregarDestinatario();
  const clave = fachada.destinatarios()[0].clave;
  fachada.cambiarDestinatario({ ...fachada.destinatarios()[0], identificacion: '1710034065', razonSocial: 'Cliente Prueba', direccion: 'Calle 2', motivoTraslado: 'Venta' });
  fachada.agregarDetalle(clave);
  fachada.cambiarDetalle(clave, { ...fachada.destinatarios()[0].detalles[0], codigoPrincipal: 'P1', descripcion: 'Producto', cantidad: 3 });
  return { ...contexto, clave };
}

const LINEA_FACTURADA = { itemId: 'item-1', codigoPrincipal: 'P1', codigoAuxiliar: null, descripcion: 'Producto', cantidad: 2, precioUnitario: 5, descuento: 0, impuestos: [{ codigo: '2', codigoPorcentaje: '4' }] };

describe('FachadaGuiaRemision', () => {
  it('deberia empezar con el traslado de hoy y exigir al menos un destinatario', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(fachada.transporte().fechaInicio).toBe(obtenerHoyEcuador());
    expect(fachada.tiposComprobante().length).toBeGreaterThan(0);
    expect(fachada.validar()).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_SIN_DESTINATARIOS);
  });

  it('deberia sumar los bienes de todos los destinatarios', async () => {
    const { fachada, clave } = await prepararGuia();
    expect(fachada.totalBienes()).toBe(3);
    fachada.quitarDetalle(clave, fachada.destinatarios()[0].detalles[0].clave);
    expect(fachada.totalBienes()).toBe(0);
  });

  it('deberia emitir por su propio puerto y volver a empezar con otra guía', async () => {
    const { fachada, emision, factura } = await prepararGuia();

    expect(await fachada.emitir()).toBe(true);

    expect(factura.solicitudes).toHaveLength(0);
    const [{ solicitud }] = emision.solicitudes;
    expect(solicitud.borrador.transporte.placa).toBe('ABC1234');
    expect(solicitud.borrador.destinatarios[0].detalles[0]).toMatchObject({ codigoPrincipal: 'P1', cantidad: 3 });
    expect(fachada.aviso()).toBe(AVISO_GUIA_EMITIDA);

    fachada.nuevoComprobante();
    expect(fachada.destinatarios()).toHaveLength(0);
    expect(fachada.emitido()).toBeNull();
    expect(fachada.transporte().placa).toBe('');
  });

  it('deberia reintentar con la misma clave y reconocer la guía repetida', async () => {
    const { fachada, emision } = await prepararGuia();
    emision.fallas.push(new Error('sin red'));

    expect(await fachada.emitir()).toBe(false);
    expect(await fachada.emitir()).toBe(true);

    expect(emision.solicitudes[0].clave).toBe(emision.solicitudes[1].clave);
  });
});
