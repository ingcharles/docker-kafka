import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { OpcionCatalogo } from '../../dominio/emitido/interfaces/opcion-catalogo';
import type { CodigoRetencion } from '../../dominio/retencion/interfaces/codigo-retencion';
import type { TarifaImpuesto } from '../../dominio/tarifa/interfaces/tarifa-impuesto';
import { DatosTransporte } from '../../presentacion/datos-transporte/datos-transporte';
import { CatalogosEnMemoria, ClientesEnMemoria, EmisionEnMemoria, EmisorEnMemoria, FacturasEnMemoria, ItemsEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { FachadaFactura } from '../fachada-factura/fachada-factura';
import { FachadaGuiaRemision } from '../fachada-guia-remision/fachada-guia-remision';
import { FachadaNotaDebito } from '../fachada-nota-debito/fachada-nota-debito';
import { FachadaRetencion } from '../fachada-retencion/fachada-retencion';
import {
  BUSQUEDA_CLIENTES, BUSQUEDA_FACTURAS, BUSQUEDA_ITEMS, CATALOGOS_SRI, EMISION_FACTURA, EMISION_GUIA_REMISION, EMISION_NOTA_CREDITO, EMISION_NOTA_DEBITO,
  EMISION_RETENCION, LECTURA_EMISOR, SHELL,
} from '../puertos';

/** Marca como predeterminada una fila que no es la primera, para distinguirla de lo que la pantalla elegiría sin marca. */
function marcar<T extends { readonly predeterminado?: boolean }>(filas: readonly T[], elegida: (fila: T) => boolean): readonly T[] {
  return filas.map((fila) => (elegida(fila) ? { ...fila, predeterminado: true } : fila));
}

class CatalogosMarcados extends CatalogosEnMemoria {
  override async listarTarifas(): Promise<readonly TarifaImpuesto[]> {
    return marcar(await super.listarTarifas(), (tarifa) => tarifa.codigoPorcentaje === '0');
  }
  override async listarFormasPago(): Promise<readonly OpcionCatalogo[]> {
    return marcar(await super.listarFormasPago(), (forma) => forma.codigo === '19');
  }
  override async listarTiposIdentificacion(): Promise<readonly OpcionCatalogo[]> {
    return marcar(await super.listarTiposIdentificacion(), (tipo) => tipo.codigo === '07');
  }
  override async listarImpuestosRetencion(): Promise<readonly OpcionCatalogo[]> {
    return marcar(await super.listarImpuestosRetencion(), (impuesto) => impuesto.codigo === '2');
  }
  override async listarCodigosRetencion(): Promise<readonly CodigoRetencion[]> {
    return marcar(await super.listarCodigosRetencion(), (fila) => fila.codigo === '1' || fila.codigo === '338');
  }
  override async listarTiposComprobante(): Promise<readonly OpcionCatalogo[]> {
    return marcar(await super.listarTiposComprobante(), (tipo) => tipo.codigo === '03');
  }
}

function preparar(): void {
  const otra = new EmisionEnMemoria<never>();
  TestBed.configureTestingModule({
    providers: [
      FachadaFactura,
      FachadaGuiaRemision,
      FachadaNotaDebito,
      FachadaRetencion,
      { provide: LECTURA_EMISOR, useValue: new EmisorEnMemoria() },
      { provide: CATALOGOS_SRI, useValue: new CatalogosMarcados() },
      { provide: BUSQUEDA_ITEMS, useValue: new ItemsEnMemoria() },
      { provide: BUSQUEDA_CLIENTES, useValue: new ClientesEnMemoria() },
      { provide: BUSQUEDA_FACTURAS, useValue: new FacturasEnMemoria() },
      { provide: EMISION_FACTURA, useValue: otra },
      { provide: EMISION_GUIA_REMISION, useValue: otra },
      { provide: EMISION_NOTA_CREDITO, useValue: otra },
      { provide: EMISION_NOTA_DEBITO, useValue: otra },
      { provide: EMISION_RETENCION, useValue: otra },
      { provide: SHELL, useValue: new ShellEnMemoria(['emision-comprobantes:*']) },
    ],
  });
}

describe('Valores predeterminados de los catálogos al emitir', () => {
  it('deberia traer elegidos el tipo de identificacion, la forma de pago y el iva marcados', async () => {
    preparar();
    const fachada = TestBed.inject(FachadaFactura);
    await fachada.cargar();
    fachada.agregarLineaManual();

    expect(fachada.comprador().tipoIdentificacion).toBe('07');
    expect(fachada.pagos()[0].formaPago).toBe('19');
    expect(fachada.lineas()[0].codigoPorcentajeIva).toBe('0');

    fachada.nuevoComprobante();
    expect(fachada.comprador().tipoIdentificacion).toBe('07');
    expect(fachada.pagos()[0].formaPago).toBe('19');
  });

  it('deberia respetar lo que la persona ya eligio al volver a cargar los catalogos', async () => {
    preparar();
    const fachada = TestBed.inject(FachadaFactura);
    await fachada.cargar();
    fachada.cambiarComprador({ ...fachada.comprador(), tipoIdentificacion: '05' });

    await fachada.cargar();

    expect(fachada.comprador().tipoIdentificacion).toBe('05');
  });

  it('deberia traer elegida la tarifa marcada en la nota de debito, tambien al empezar otra', async () => {
    preparar();
    const fachada = TestBed.inject(FachadaNotaDebito);
    await fachada.cargar();
    expect(fachada.codigoIva()).toBe('0');

    fachada.elegirIva('4');
    fachada.nuevoComprobante();
    expect(fachada.codigoIva()).toBe('0');
  });

  it('deberia traer elegido el tipo de identificacion del transportista y mostrarlo en el formulario', async () => {
    preparar();
    const fachada = TestBed.inject(FachadaGuiaRemision);
    const fixture = TestBed.createComponent(DatosTransporte);
    fixture.detectChanges();

    await fachada.cargar();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fachada.transporte().tipoIdentificacion).toBe('07');
    const combo = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>('select');
    expect(combo?.selectedOptions[0]?.textContent?.trim()).toBe('CONSUMIDOR FINAL');
  });

  it('deberia traer elegidos el documento, el impuesto y el codigo marcados en la retencion', async () => {
    preparar();
    const fachada = TestBed.inject(FachadaRetencion);
    await fachada.cargar();
    fachada.agregarDocumento();
    const clave = fachada.documentos()[0].clave;
    fachada.agregarImpuesto(clave);
    fachada.agregarRetencion(clave);
    const documento = () => fachada.documentos()[0];

    expect(documento().tipoDocumento).toBe('03');
    expect(documento().impuestos[0]).toMatchObject({ impuestoCodigo: '2', codigoPorcentaje: '0', tarifa: 0 });
    expect(documento().retenciones[0]).toMatchObject({ impuestoCodigo: '2', codigoRetencion: '1', porcentaje: 30 });

    fachada.cambiarRetencion(clave, { ...documento().retenciones[0], impuestoCodigo: '1' });
    expect(documento().retenciones[0].codigoRetencion).toBe('338');
  });
});
