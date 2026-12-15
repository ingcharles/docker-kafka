import type { TarifaImpuesto } from '../tarifa/interfaces/tarifa-impuesto';
import { resolverImpuesto } from '../tarifa/tarifa';
import { aCalculable, cambiarLinea, crearLineaDesdeItem, crearLineaManual, tieneIva } from './linea';
import type { ItemVendible } from './interfaces/item-vendible';

const TARIFAS: TarifaImpuesto[] = [
  { impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: 'IVA 15%', tarifa: 15, tipoTarifa: 'PORCENTAJE' },
  { impuestoCodigo: '2', codigoPorcentaje: '0', descripcion: 'IVA 0%', tarifa: 0, tipoTarifa: 'PORCENTAJE' },
  { impuestoCodigo: '3', codigoPorcentaje: '3031', descripcion: 'ICE USD 10', tarifa: 10, tipoTarifa: 'ESPECIFICA' },
  { impuestoCodigo: '3', codigoPorcentaje: '3031', descripcion: 'ICE 75%', tarifa: 75, tipoTarifa: 'PORCENTAJE' },
  { impuestoCodigo: '5', codigoPorcentaje: '5001', descripcion: 'IRBPNR', tarifa: 0.02, tipoTarifa: 'ESPECIFICA' },
];

const ITEM: ItemVendible = {
  id: 'i-1', codigoPrincipal: 'LIC-1', codigoAuxiliar: null, descripcion: 'Licor', precioUnitario: 12.5, codigoPorcentajeIva: '4',
  codigoIce: '3031', codigoIrbpnr: '5001',
};

describe('linea del comprobante', () => {
  it('deberia copiar el item con sus impuestos del catalogo', () => {
    const linea = crearLineaDesdeItem(7, ITEM, TARIFAS);
    expect(linea).toMatchObject({ clave: 7, itemId: 'i-1', codigoPrincipal: 'LIC-1', codigoAuxiliar: '', cantidad: 1, precioUnitario: 12.5 });
    expect(linea.impuestos.map((impuesto) => `${impuesto.codigo}-${impuesto.tipoTarifa}`)).toEqual(['2-PORCENTAJE', '3-PORCENTAJE', '5-ESPECIFICA']);
  });

  it('deberia preferir la tarifa porcentual y devolver null si no esta vigente', () => {
    expect(resolverImpuesto(TARIFAS, '3', '3031')?.tarifa).toBe(75);
    expect(resolverImpuesto(TARIFAS, '2', '8')).toBeNull();
  });

  it('deberia cambiar el IVA y conservar los demas impuestos', () => {
    const linea = crearLineaDesdeItem(1, ITEM, TARIFAS);
    const cambiada = cambiarLinea(linea, { ...linea, codigoPorcentajeIva: '0', cantidad: 2 }, TARIFAS);
    expect(cambiada.cantidad).toBe(2);
    expect(cambiada.impuestos.map((impuesto) => impuesto.codigoPorcentaje)).toEqual(['0', '3031', '5001']);
    expect(cambiarLinea(linea, { ...linea, descripcion: 'Otro' }, TARIFAS).impuestos).toBe(linea.impuestos);
  });

  it('deberia crear una linea manual y tratar vacios como cero al calcular', () => {
    const manual = crearLineaManual(2, '8', TARIFAS);
    expect(tieneIva(manual)).toBe(false);
    expect(aCalculable(manual)).toEqual({ cantidad: 1, precioUnitario: 0, descuento: 0, impuestos: [] });
  });
});
