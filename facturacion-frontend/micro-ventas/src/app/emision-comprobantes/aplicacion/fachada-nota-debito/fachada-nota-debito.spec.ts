import { TestBed } from '@angular/core/testing';
import { ERROR_SIN_IVA, ERROR_SIN_MOTIVOS } from '../../dominio/nota-debito/nota-debito';
import type { DocumentoModificado } from '../../dominio/nota-credito/interfaces/documento-modificado';
import { CatalogosEnMemoria, ClientesEnMemoria, EmisionEnMemoria, EmisorEnMemoria, ItemsEnMemoria, ShellEnMemoria, FacturasEnMemoria } from '../dobles-en-memoria';
import type { SolicitudNotaDebito } from '../interfaces/solicitud-nota-debito';
import { BUSQUEDA_CLIENTES, BUSQUEDA_ITEMS, CATALOGOS_SRI, BUSQUEDA_FACTURAS, EMISION_FACTURA, EMISION_NOTA_CREDITO, EMISION_NOTA_DEBITO, LECTURA_EMISOR, SHELL } from '../puertos';
import { AVISO_DEBITO_EMITIDA, FachadaNotaDebito } from './fachada-nota-debito';

const DOCUMENTO: DocumentoModificado = { numero: '001-001-000000123', fecha: '2026-01-10', motivo: '' };

function crear() {
  const emision = new EmisionEnMemoria<SolicitudNotaDebito>();
  const otra = new EmisionEnMemoria<never>();
  TestBed.configureTestingModule({
    providers: [
      FachadaNotaDebito,
      { provide: LECTURA_EMISOR, useValue: new EmisorEnMemoria() },
      { provide: CATALOGOS_SRI, useValue: new CatalogosEnMemoria() },
      { provide: BUSQUEDA_ITEMS, useValue: new ItemsEnMemoria() },
      { provide: BUSQUEDA_CLIENTES, useValue: new ClientesEnMemoria() },
      { provide: EMISION_FACTURA, useValue: otra },
      { provide: BUSQUEDA_FACTURAS, useValue: new FacturasEnMemoria([], [LINEA_FACTURADA]) },
      { provide: EMISION_NOTA_CREDITO, useValue: otra },
      { provide: EMISION_NOTA_DEBITO, useValue: emision },
      { provide: SHELL, useValue: new ShellEnMemoria(['emision-comprobantes:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaNotaDebito), emision, otra };
}

async function prepararNota() {
  const contexto = crear();
  await contexto.fachada.cargar();
  contexto.fachada.usarConsumidorFinal();
  contexto.fachada.cambiarDocumento(DOCUMENTO);
  contexto.fachada.agregarMotivo({ razon: '', valor: null });
  contexto.fachada.cambiarMotivo({ ...contexto.fachada.motivos()[0], razon: 'Intereses por mora', valor: 10 });
  contexto.fachada.elegirIva(contexto.fachada.tarifasIva()[0].codigoPorcentaje);
  return contexto;
}

const LINEA_FACTURADA = { itemId: 'item-1', codigoPrincipal: 'P1', codigoAuxiliar: null, descripcion: 'Producto', cantidad: 2, precioUnitario: 5, descuento: 0, impuestos: [{ codigo: '2', codigoPorcentaje: '4' }] };

describe('FachadaNotaDebito', () => {
  it('deberia pedir motivos y la tarifa de IVA antes de emitir', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    fachada.usarConsumidorFinal();
    fachada.cambiarDocumento(DOCUMENTO);
    expect(fachada.validar()).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_SIN_MOTIVOS);
    expect(fachada.errorAccion()).toContain(ERROR_SIN_IVA);
  });

  it('deberia agregar, cambiar y quitar motivos y calcular los totales con el IVA elegido', async () => {
    const { fachada } = await prepararNota();
    expect(fachada.totalesDebito().subtotalSinImpuestos).toBe(10);
    expect(fachada.impuesto()?.codigo).toBe('2');
    fachada.agregarMotivo({ razon: '', valor: null });
    expect(fachada.motivos()).toHaveLength(2);
    fachada.quitarMotivo(fachada.motivos()[1].clave);
    expect(fachada.motivos()).toHaveLength(1);
  });

  it('deberia emitir por su propio puerto con los motivos y el impuesto', async () => {
    const { fachada, emision, otra } = await prepararNota();

    expect(await fachada.emitir()).toBe(true);

    expect(otra.solicitudes).toHaveLength(0);
    const [{ solicitud }] = emision.solicitudes;
    expect(solicitud.borrador.motivos).toEqual([expect.objectContaining({ razon: 'Intereses por mora', valor: 10 })]);
    expect(solicitud.borrador.impuesto?.codigo).toBe('2');
    expect(solicitud.borrador.documento).toEqual(DOCUMENTO);
    expect(fachada.aviso()).toBe(AVISO_DEBITO_EMITIDA);

    fachada.nuevoComprobante();
    expect(fachada.motivos()).toEqual([]);
    expect(fachada.codigoIva()).toBe('');
  });
});
