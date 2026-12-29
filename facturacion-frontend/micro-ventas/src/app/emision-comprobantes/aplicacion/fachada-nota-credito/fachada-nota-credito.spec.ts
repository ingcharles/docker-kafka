import { TestBed } from '@angular/core/testing';
import { ERROR_SIN_EMPRESA } from '../../dominio/emisor/emisor';
import { ERROR_MOTIVO, ERROR_NUMERO_DOCUMENTO, ERROR_SIN_LINEAS_NOTA } from '../../dominio/nota-credito/nota-credito';
import type { DocumentoModificado } from '../../dominio/nota-credito/interfaces/documento-modificado';
import {
  CatalogosEnMemoria, ClientesEnMemoria, EmisionEnMemoria, EmisorEnMemoria, ITEM, ItemsEnMemoria, ShellEnMemoria, FacturasEnMemoria,
} from '../dobles-en-memoria';
import type { SolicitudFactura } from '../interfaces/solicitud-factura';
import type { SolicitudNotaCredito } from '../interfaces/solicitud-nota-credito';
import { BUSQUEDA_CLIENTES, BUSQUEDA_ITEMS, CATALOGOS_SRI, BUSQUEDA_FACTURAS, EMISION_FACTURA, EMISION_NOTA_CREDITO, LECTURA_EMISOR, SHELL } from '../puertos';
import { AVISO_NOTA_EMITIDA, AVISO_NOTA_REPETIDA, FachadaNotaCredito } from './fachada-nota-credito';

const DOCUMENTO: DocumentoModificado = { numero: '001-001-000000123', fecha: '2026-01-10', motivo: 'Devolución de mercadería' };

function crear(emisor = new EmisorEnMemoria()) {
  const emisionNota = new EmisionEnMemoria<SolicitudNotaCredito>();
  const emisionFactura = new EmisionEnMemoria<SolicitudFactura>();
  TestBed.configureTestingModule({
    providers: [
      FachadaNotaCredito,
      { provide: LECTURA_EMISOR, useValue: emisor },
      { provide: CATALOGOS_SRI, useValue: new CatalogosEnMemoria() },
      { provide: BUSQUEDA_ITEMS, useValue: new ItemsEnMemoria() },
      { provide: BUSQUEDA_CLIENTES, useValue: new ClientesEnMemoria() },
      { provide: EMISION_FACTURA, useValue: emisionFactura },
      { provide: BUSQUEDA_FACTURAS, useValue: new FacturasEnMemoria([], [LINEA_FACTURADA]) },
      { provide: EMISION_NOTA_CREDITO, useValue: emisionNota },
      { provide: SHELL, useValue: new ShellEnMemoria(['emision-comprobantes:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaNotaCredito), emisionNota, emisionFactura };
}

async function prepararNota() {
  const contexto = crear();
  await contexto.fachada.cargar();
  await contexto.fachada.cargarPermisos();
  contexto.fachada.usarConsumidorFinal();
  contexto.fachada.agregarItem(ITEM);
  contexto.fachada.cambiarDocumento(DOCUMENTO);
  return contexto;
}

const LINEA_FACTURADA = { itemId: 'item-1', codigoPrincipal: 'P1', codigoAuxiliar: null, descripcion: 'Producto', cantidad: 2, precioUnitario: 5, descuento: 0, impuestos: [{ codigo: '2', codigoPorcentaje: '4' }] };

describe('FachadaNotaCredito', () => {
  it('deberia avisar si no hay empresa activa', async () => {
    const { fachada } = crear(new EmisorEnMemoria(null));
    await fachada.cargar();
    expect(fachada.validar()).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_SIN_EMPRESA);
  });

  it('deberia pedir las líneas y los datos de la factura que corrige, sin exigir pagos', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    fachada.usarConsumidorFinal();
    expect(fachada.validar()).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_SIN_LINEAS_NOTA);
    expect(fachada.errorAccion()).toContain(ERROR_NUMERO_DOCUMENTO);
    expect(fachada.errorAccion()).toContain(ERROR_MOTIVO);
    expect(fachada.errorAccion()).not.toContain('forma de pago');
  });

  it('deberia emitir la nota por su propio puerto con el documento, el detalle y el punto de venta', async () => {
    const { fachada, emisionNota, emisionFactura } = await prepararNota();

    expect(await fachada.emitir()).toBe(true);

    expect(emisionFactura.solicitudes).toHaveLength(0);
    expect(emisionNota.solicitudes).toHaveLength(1);
    const { solicitud } = emisionNota.solicitudes[0];
    expect(solicitud.borrador.documento).toEqual(DOCUMENTO);
    expect(solicitud.borrador.lineas).toHaveLength(1);
    expect(solicitud.puntoVenta.establecimiento.codigo).toBe('002');
    expect(fachada.emitido()?.numero).toBe('002-001-000000001');
    expect(fachada.aviso()).toBe(AVISO_NOTA_EMITIDA);
  });

  it('deberia conservar la clave si se repite el envío y avisar que no se creó otra nota', async () => {
    const { fachada, emisionNota } = await prepararNota();
    emisionNota.fallas.push(new Error('sin red'));

    expect(await fachada.emitir()).toBe(false);
    expect(await fachada.emitir()).toBe(true);
    expect(emisionNota.solicitudes[0].clave).toBe(emisionNota.solicitudes[1].clave);

    fachada.nuevoComprobante();
    expect(fachada.documento().numero).toBe('');
    expect(fachada.lineas()).toHaveLength(0);
    expect(AVISO_NOTA_REPETIDA).toContain('nota de crédito');
  });

  it('deberia traer las lineas de la factura elegida', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    await fachada.usarFactura({ id: 'f1', numero: '001-001-000000001', fecha: '2026-12-01', autorizacion: '', tipoIdentificacion: '05', identificacion: '1710034065', razonSocial: 'Ana', direccion: '', correo: '', importeTotal: 11.5 });

    expect(fachada.lineas()).toHaveLength(1);
    expect(fachada.lineas()[0]).toMatchObject({ itemId: 'item-1', cantidad: 2, precioUnitario: 5, descuento: null, codigoPorcentajeIva: '4' });
  });

  it('deberia marcar una linea como mercaderia devuelta sin tocar las demas', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    await fachada.usarFactura({ id: 'f1', numero: '001-001-000000001', fecha: '2026-12-01', autorizacion: '', tipoIdentificacion: '05', identificacion: '1710034065', razonSocial: 'Ana', direccion: '', correo: '', importeTotal: 11.5 });
    const linea = fachada.lineas()[0];

    fachada.cambiarLinea(linea.clave, { codigoPrincipal: 'P1', descripcion: 'Producto', cantidad: 1, precioUnitario: 5, descuento: null, codigoPorcentajeIva: '4', devuelveInventario: true });

    expect(fachada.permiteDevolver).toBe(true);
    expect(fachada.lineas()[0].devuelveInventario).toBe(true);
  });
});
