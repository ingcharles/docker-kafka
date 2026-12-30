import { AVISO_SIN_CLIENTES, AVISO_SIN_ITEMS } from '../../dominio/busqueda/busqueda';
import { TestBed } from '@angular/core/testing';
import { ErrorApi } from '@facturacion-frontend/comun';
import { CONSUMIDOR_FINAL } from '../../dominio/cliente/cliente';
import { ERROR_SIN_EMPRESA, ERROR_SIN_PUNTO_VENTA } from '../../dominio/emisor/emisor';
import { ERROR_SIN_LINEAS } from '../../dominio/factura/factura';
import {
  CLIENTE, CatalogosEnMemoria, ClientesEnMemoria, EmisionEnMemoria, EmisorEnMemoria, ITEM, ItemsEnMemoria, ShellEnMemoria,
} from '../dobles-en-memoria';
import { BUSQUEDA_CLIENTES, BUSQUEDA_ITEMS, CATALOGOS_SRI, EMISION_FACTURA, LECTURA_EMISOR, SHELL } from '../puertos';
import { AVISO_EMITIDA, AVISO_REPETIDA, FachadaFactura } from './fachada-factura';

function crear(emisor = new EmisorEnMemoria()) {
  const emision = new EmisionEnMemoria();
  const items = new ItemsEnMemoria();
  const shell = new ShellEnMemoria(['emision-comprobantes:*']);
  TestBed.configureTestingModule({
    providers: [
      FachadaFactura,
      { provide: LECTURA_EMISOR, useValue: emisor },
      { provide: CATALOGOS_SRI, useValue: new CatalogosEnMemoria() },
      { provide: BUSQUEDA_ITEMS, useValue: items },
      { provide: BUSQUEDA_CLIENTES, useValue: new ClientesEnMemoria() },
      { provide: EMISION_FACTURA, useValue: emision },
      { provide: SHELL, useValue: shell },
    ],
  });
  return { fachada: TestBed.inject(FachadaFactura), emision, items, shell };
}

async function prepararFactura() {
  const contexto = crear();
  await contexto.fachada.cargar();
  contexto.fachada.usarConsumidorFinal();
  contexto.fachada.agregarItem(ITEM);
  return contexto;
}

describe('FachadaFactura', () => {
  it('deberia cargar la empresa y elegir el punto de venta por defecto', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(fachada.establecimiento()?.codigo).toBe('002');
    expect(fachada.puntoEmision()?.codigo).toBe('001');
    expect(fachada.formasPago()).toHaveLength(2);
    expect(fachada.tarifasIva()).toHaveLength(2);

    await fachada.elegirEstablecimiento('est-1');
    expect(fachada.puntoEmision()?.id).toBe('p-1');
    fachada.elegirPunto('no-existe');
    expect(fachada.puntoVenta()).toBeNull();
  });

  it('deberia avisar si no hay empresa activa', async () => {
    const { fachada } = crear(new EmisorEnMemoria(null));
    await fachada.cargar();
    expect(fachada.errorCarga()).toBe(ERROR_SIN_EMPRESA);
    expect(fachada.validar()).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_SIN_EMPRESA);
  });

  it('deberia contar cada intento de validar para que las filas marquen sus campos en rojo', async () => {
    const { fachada } = crear(new EmisorEnMemoria(null));
    await fachada.cargar();
    expect(fachada.intentosValidacion()).toBe(0);
    fachada.validar();
    fachada.validar();
    expect(fachada.intentosValidacion()).toBe(2);
  });

  it('deberia armar lineas, totales y un pago unico igual al total', async () => {
    const { fachada } = await prepararFactura();
    fachada.agregarLineaManual();
    const [, manual] = fachada.lineas();
    fachada.cambiarLinea(manual.clave, { ...manual, codigoPrincipal: 'SRV', descripcion: 'Instalación', precioUnitario: 5, codigoPorcentajeIva: '0' });

    expect(fachada.totales().importeTotal).toBe(16.5);
    expect(fachada.pagosEfectivos()[0].total).toBe(16.5);
    expect(fachada.porAsignar()).toBe(0);

    fachada.quitarLinea(manual.clave);
    expect(fachada.totales().importeTotal).toBe(11.5);
  });

  it('deberia repartir el total entre varias formas de pago', async () => {
    const { fachada } = await prepararFactura();
    fachada.agregarPago({ formaPago: '', total: null, plazo: '', unidadTiempo: '' });
    expect(fachada.pagos()[0].total).toBe(11.5);
    const [primero, segundo] = fachada.pagos();
    fachada.cambiarPago({ ...primero, total: 10 });
    fachada.cambiarPago({ ...segundo, formaPago: '19', total: 1 });
    expect(fachada.porAsignar()).toBe(0.5);
    expect(fachada.validar()).toBe(false);

    fachada.quitarPago(segundo.clave);
    fachada.quitarPago(primero.clave);
    expect(fachada.pagos()).toHaveLength(1);
    expect(fachada.validar()).toBe(true);
  });

  it('deberia avisar cuando la busqueda no encuentra nada', async () => {
    const { fachada } = crear();

    await fachada.buscarClientes('zzzz');
    await fachada.buscarItems('zzzz');

    expect(fachada.avisoClientes()).toBe(AVISO_SIN_CLIENTES);
    expect(fachada.avisoItems()).toBe(AVISO_SIN_ITEMS);

    await fachada.buscarClientes('  ');
    expect(fachada.avisoClientes()).toBeUndefined();
  });

  it('deberia buscar items y clientes y usar el cliente como comprador', async () => {
    const { fachada, items } = crear();
    await fachada.buscarItems('  ');
    expect(items.textos).toEqual([]);
    await fachada.buscarItems('tecla');
    expect(fachada.itemsEncontrados()).toEqual([ITEM]);
    await fachada.buscarClientes('ana');
    fachada.usarCliente(CLIENTE);
    expect(fachada.comprador()).toMatchObject({ identificacion: '1712345678', correo: 'ana@example.com', direccion: '' });
    expect(fachada.clientesEncontrados()).toEqual([]);
  });

  it('deberia validar antes de emitir', async () => {
    const { fachada, emision } = crear();
    await fachada.cargar();
    fachada.usarConsumidorFinal();
    expect(await fachada.emitir()).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_SIN_LINEAS);

    await fachada.elegirEstablecimiento('');
    expect(fachada.validar()).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_SIN_PUNTO_VENTA);
    expect(emision.solicitudes).toEqual([]);
  });

  it('deberia emitir y abrir el comprobante en consulta', async () => {
    const { fachada, emision, shell } = await prepararFactura();
    fachada.agregarAdicional({ nombre: '', valor: '' });
    fachada.cambiarAdicional({ ...fachada.adicionales()[0], nombre: 'Vendedor', valor: 'Luis' });

    expect(await fachada.emitir()).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_EMITIDA);
    const [{ solicitud }] = emision.solicitudes;
    expect(solicitud.puntoVenta.puntoEmision.codigo).toBe('001');
    expect(solicitud.borrador.comprador).toEqual(CONSUMIDOR_FINAL);
    expect(solicitud.borrador.pagos).toEqual([{ clave: 0, formaPago: '01', total: 11.5, plazo: '', unidadTiempo: '' }]);
    expect(solicitud.borrador.adicionales).toEqual([expect.objectContaining({ nombre: 'Vendedor', valor: 'Luis' })]);

    fachada.verEnConsulta();
    expect(shell.navegaciones).toEqual(['/consulta-comprobantes/comprobantes/f-1']);

    fachada.nuevoComprobante();
    expect(fachada.lineas()).toEqual([]);
    expect(fachada.emitido()).toBeNull();
    expect(fachada.intentosValidacion()).toBe(0);
    fachada.agregarAdicional({ nombre: '', valor: '' });
    fachada.quitarAdicional(fachada.adicionales()[0].clave);
    expect(fachada.adicionales()).toEqual([]);
  });

  it('deberia reintentar con la misma clave tras un corte y renovarla si la API rechaza los datos', async () => {
    const { fachada, emision } = await prepararFactura();
    emision.fallas.push(new ErrorApi(0, undefined, 'Sin conexión'), new ErrorApi(400, 'COMP-400-1', 'Datos inválidos'));

    expect(await fachada.emitir()).toBe(false);
    expect(fachada.errorAccion()).toContain('Sin conexión');
    expect(await fachada.emitir()).toBe(false);
    expect(await fachada.emitir()).toBe(true);

    const [primera, segunda, tercera] = emision.solicitudes.map((solicitud) => solicitud.clave);
    expect(segunda).toBe(primera);
    expect(tercera).not.toBe(segunda);
  });

  it('deberia avisar si la emision ya existia con la misma clave', async () => {
    const { fachada, emision } = await prepararFactura();
    emision.fallas.push(new ErrorApi(503, undefined, 'No disponible'));
    await fachada.emitir();
    const clave = emision.solicitudes[0].clave;
    await emision.emitir(emision.solicitudes[0].solicitud, clave); // el primer envío sí llegó al servidor
    expect(await fachada.emitir()).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_REPETIDA);
  });
});
