import { calcularSubtotalLinea, calcularTotales } from './calculo';
import type { ImpuestoLinea } from './interfaces/impuesto-linea';
import type { LineaCalculable } from './interfaces/linea-calculable';

const IVA_15: ImpuestoLinea = { codigo: '2', codigoPorcentaje: '4', tipoTarifa: 'PORCENTAJE', tarifa: 15 };
const IVA_0: ImpuestoLinea = { codigo: '2', codigoPorcentaje: '0', tipoTarifa: 'PORCENTAJE', tarifa: 0 };
const ICE_75: ImpuestoLinea = { codigo: '3', codigoPorcentaje: '3031', tipoTarifa: 'PORCENTAJE', tarifa: 75 };
const IRBPNR: ImpuestoLinea = { codigo: '5', codigoPorcentaje: '5001', tipoTarifa: 'ESPECIFICA', tarifa: 0.02 };

function linea(cantidad: number, precioUnitario: number, impuestos: ImpuestoLinea[], descuento = 0): LineaCalculable {
  return { cantidad, precioUnitario, descuento, impuestos };
}

describe('calculo de totales', () => {
  it('deberia calcular el IVA y el total de una linea simple', () => {
    expect(calcularTotales([linea(2, 10, [IVA_15])])).toEqual({
      subtotalSinImpuestos: 20, totalDescuento: 0, totalIva: 3, totalIce: 0, totalIrbpnr: 0, importeTotal: 23,
    });
  });

  it('deberia redondear half up como BigDecimal y no como la coma flotante', () => {
    // 0,10 × 15 % = 0,015 → 0,02 (en coma flotante 0.015 se guarda como 0.01499… y redondearía a 0,01)
    expect(calcularTotales([linea(1, 0.1, [IVA_15])]).totalIva).toBe(0.02);
    expect(calcularTotales([linea(1, 0.1, [IVA_0]), linea(1, 0.2, [IVA_0])]).importeTotal).toBe(0.3);
  });

  it('deberia dejar la base sin redondear y redondear solo el total, como el servidor', () => {
    // 3 × 0,333333 = 0,999999; IVA 15 % = 0,14999985 → 0,15; total 0,999999 + 0,15 = 1,149999 → 1,15
    const totales = calcularTotales([linea(3, 0.333333, [IVA_15])]);
    expect(totales.subtotalSinImpuestos).toBe(1);
    expect(totales.totalIva).toBe(0.15);
    expect(totales.importeTotal).toBe(1.15);
  });

  it('deberia sumar el ICE a la base del IVA y dejar fuera el IRBPNR', () => {
    const totales = calcularTotales([linea(1, 10, [IVA_15, ICE_75]), linea(3, 1, [IVA_15, IRBPNR])]);
    // línea 1: ICE 7,50; IVA (10 + 7,50) × 15 % = 2,625 → 2,63. Línea 2: IRBPNR 3 × 0,02 = 0,06; IVA 3 × 15 % = 0,45
    expect(totales.totalIce).toBe(7.5);
    expect(totales.totalIrbpnr).toBe(0.06);
    expect(totales.totalIva).toBe(3.08);
    expect(totales.importeTotal).toBe(23.64);
  });

  it('deberia restar el descuento de la base', () => {
    const totales = calcularTotales([linea(1, 10, [IVA_15], 1)]);
    expect(totales.totalDescuento).toBe(1);
    expect(totales.subtotalSinImpuestos).toBe(9);
    expect(totales.importeTotal).toBe(10.35);
    expect(calcularSubtotalLinea(linea(1, 10, [IVA_15], 1))).toBe(9);
  });

  it('deberia dar cero sin lineas', () => {
    expect(calcularTotales([]).importeTotal).toBe(0);
  });
});
