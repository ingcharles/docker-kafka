import { TestBed } from '@angular/core/testing';
import { ERROR_PROVEEDOR_CONSUMIDOR_FINAL } from '../../dominio/liquidacion-compra/liquidacion-compra';
import {
  CatalogosEnMemoria, ClientesEnMemoria, EmisionEnMemoria, EmisorEnMemoria, ITEM, ItemsEnMemoria, ShellEnMemoria,
} from '../dobles-en-memoria';
import type { SolicitudFactura } from '../interfaces/solicitud-factura';
import { BUSQUEDA_CLIENTES, BUSQUEDA_ITEMS, CATALOGOS_SRI, EMISION_FACTURA, EMISION_LIQUIDACION_COMPRA, LECTURA_EMISOR, SHELL } from '../puertos';
import { AVISO_LIQUIDACION_EMITIDA, FachadaLiquidacionCompra } from './fachada-liquidacion-compra';

function crear() {
  const emisionLiquidacion = new EmisionEnMemoria<SolicitudFactura>();
  const emisionFactura = new EmisionEnMemoria<SolicitudFactura>();
  TestBed.configureTestingModule({
    providers: [
      FachadaLiquidacionCompra,
      { provide: LECTURA_EMISOR, useValue: new EmisorEnMemoria() },
      { provide: CATALOGOS_SRI, useValue: new CatalogosEnMemoria() },
      { provide: BUSQUEDA_ITEMS, useValue: new ItemsEnMemoria() },
      { provide: BUSQUEDA_CLIENTES, useValue: new ClientesEnMemoria() },
      { provide: EMISION_FACTURA, useValue: emisionFactura },
      { provide: EMISION_LIQUIDACION_COMPRA, useValue: emisionLiquidacion },
      { provide: SHELL, useValue: new ShellEnMemoria(['emision-comprobantes:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaLiquidacionCompra), emisionLiquidacion, emisionFactura };
}

describe('FachadaLiquidacionCompra', () => {
  it('deberia rechazar un proveedor consumidor final', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    fachada.usarConsumidorFinal();
    fachada.agregarItem(ITEM);
    expect(fachada.validar()).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_PROVEEDOR_CONSUMIDOR_FINAL);
  });

  it('deberia emitir por su propio puerto con el proveedor y el detalle', async () => {
    const { fachada, emisionLiquidacion, emisionFactura } = crear();
    await fachada.cargar();
    await fachada.cargarPermisos();
    fachada.cambiarComprador({ tipoIdentificacion: '05', identificacion: '1710034065', razonSocial: 'Proveedor Prueba', direccion: '', correo: '' });
    fachada.agregarItem(ITEM);

    expect(await fachada.emitir()).toBe(true);

    expect(emisionFactura.solicitudes).toHaveLength(0);
    expect(emisionLiquidacion.solicitudes).toHaveLength(1);
    expect(emisionLiquidacion.solicitudes[0].solicitud.borrador.comprador.razonSocial).toBe('Proveedor Prueba');
    expect(fachada.aviso()).toBe(AVISO_LIQUIDACION_EMITIDA);
  });
});
