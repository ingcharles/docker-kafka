import { IDENTIFICACION_CONSUMIDOR_FINAL, TIPO_CONSUMIDOR_FINAL, armarErrorLongitud } from '../identificacion/identificacion';
import { crearLineaManual } from '../linea/linea';
import type { LineaComprobante } from '../linea/interfaces/linea-comprobante';
import type { TarifaImpuesto } from '../tarifa/interfaces/tarifa-impuesto';
import { ERROR_RAZON_SOCIAL, ERROR_SIN_LINEAS, ERROR_SIN_PAGOS, FORMA_PAGO_POR_DEFECTO, armarErrorPagosNoCuadran, calcularTotalesFactura, validarFactura } from './factura';
import type { BorradorFactura } from './interfaces/borrador-factura';

const TARIFAS: TarifaImpuesto[] = [{ impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: 'IVA 15%', tarifa: 15, tipoTarifa: 'PORCENTAJE' }];

function linea(cambios: Partial<LineaComprobante> = {}): LineaComprobante {
  return { ...crearLineaManual(1, '4', TARIFAS), codigoPrincipal: 'A1', descripcion: 'Teclado', precioUnitario: 10, ...cambios };
}

const VALIDO: BorradorFactura = {
  comprador: {
    tipoIdentificacion: TIPO_CONSUMIDOR_FINAL, identificacion: IDENTIFICACION_CONSUMIDOR_FINAL, razonSocial: 'CONSUMIDOR FINAL', direccion: '',
    correo: '',
  },
  lineas: [linea()],
  pagos: [{ clave: 1, formaPago: FORMA_PAGO_POR_DEFECTO, total: 11.5, plazo: '', unidadTiempo: '' }],
  adicionales: [],
};

describe('factura', () => {
  it('deberia aceptar una factura completa y calcular sus totales', () => {
    expect(validarFactura(VALIDO)).toEqual([]);
    expect(calcularTotalesFactura(VALIDO.lineas).importeTotal).toBe(11.5);
  });

  it('deberia validar el comprador', () => {
    const errores = validarFactura({ ...VALIDO, comprador: { ...VALIDO.comprador, tipoIdentificacion: '05', identificacion: '123', razonSocial: '' } });
    expect(errores).toEqual([armarErrorLongitud(10), ERROR_RAZON_SOCIAL]);
  });

  it('deberia exigir lineas completas y con IVA vigente', () => {
    expect(validarFactura({ ...VALIDO, lineas: [] })).toContain(ERROR_SIN_LINEAS);
    const errores = validarFactura({
      ...VALIDO,
      lineas: [linea({ codigoPrincipal: ' ', descripcion: '', cantidad: 0, precioUnitario: null, impuestos: [] })],
    });
    expect(errores).toEqual(
      expect.arrayContaining([
        'Línea 1: falta el código.',
        'Línea 1: falta la descripción.',
        'Línea 1: la cantidad debe ser mayor que cero.',
        'Línea 1: el precio debe ser mayor que cero.',
        'Línea 1: elige una tarifa de IVA vigente.',
      ]),
    );
  });

  it('deberia rechazar descuentos negativos o mayores que la linea', () => {
    expect(validarFactura({ ...VALIDO, lineas: [linea({ descuento: -1 })] })).toContain('Línea 1: el descuento no puede ser negativo.');
    // 10,001 frente a 10,00: medio centavo de diferencia que un subtotal redondeado no vería
    expect(validarFactura({ ...VALIDO, lineas: [linea({ descuento: 10.001 })] })).toContain('Línea 1: el descuento supera el valor de la línea.');
  });

  it('deberia exigir que los pagos cuadren al centavo con el total', () => {
    const pagos = [
      { clave: 1, formaPago: '01', total: 5, plazo: '', unidadTiempo: '' },
      { clave: 2, formaPago: '19', total: 6.49, plazo: '', unidadTiempo: '' },
    ];
    expect(validarFactura({ ...VALIDO, pagos })).toEqual([armarErrorPagosNoCuadran(11.49, 11.5)]);
    expect(validarFactura({ ...VALIDO, pagos: [pagos[0], { ...pagos[1], total: 6.5 }] })).toEqual([]);
    expect(validarFactura({ ...VALIDO, pagos: [] })).toEqual([ERROR_SIN_PAGOS]);
  });

  it('deberia validar cada pago y su plazo', () => {
    const errores = validarFactura({ ...VALIDO, pagos: [{ clave: 1, formaPago: '', total: null, plazo: '30 dias', unidadTiempo: '' }] });
    expect(errores).toEqual([
      'Pago 1: elige la forma de pago.',
      'Pago 1: el valor debe ser mayor que cero.',
      'Pago 1: el plazo y su unidad (días, meses) van juntos.',
      'Pago 1: el plazo debe ser un número.',
    ]);
    const aPlazo = { clave: 1, formaPago: '01', total: 11.5, plazo: '30', unidadTiempo: 'dias' };
    expect(validarFactura({ ...VALIDO, pagos: [aPlazo] })).toEqual([]);
  });

  it('deberia pedir nombre y valor en la informacion adicional', () => {
    expect(validarFactura({ ...VALIDO, adicionales: [{ clave: 1, nombre: 'Vendedor', valor: ' ' }] })).toEqual([
      'Información adicional 1: escribe el nombre y el valor.',
    ]);
  });
});
