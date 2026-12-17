import { IDENTIFICACION_CONSUMIDOR_FINAL, TIPO_CONSUMIDOR_FINAL } from '../identificacion/identificacion';
import { ERROR_FECHA_FUTURA, ERROR_NUMERO_DOCUMENTO } from '../nota-credito/nota-credito';
import type { BorradorNotaDebito } from './interfaces/borrador-nota-debito';
import { ERROR_SIN_IVA, ERROR_SIN_MOTIVOS, calcularTotalesNotaDebito, validarNotaDebito } from './nota-debito';

const HOY = '2026-12-17';

const VALIDA: BorradorNotaDebito = {
  comprador: {
    tipoIdentificacion: TIPO_CONSUMIDOR_FINAL, identificacion: IDENTIFICACION_CONSUMIDOR_FINAL, razonSocial: 'CONSUMIDOR FINAL', direccion: '', correo: '',
  },
  documento: { numero: '001-001-000000123', fecha: '2026-12-10', motivo: '' },
  motivos: [{ clave: 1, razon: 'Intereses por mora', valor: 10 }, { clave: 2, razon: 'Gastos de cobranza', valor: 5.5 }],
  impuesto: { codigo: '2', codigoPorcentaje: '4', tipoTarifa: 'PORCENTAJE', tarifa: 15 },
  adicionales: [],
};

describe('nota de débito', () => {
  it('deberia calcular el IVA sobre la suma de los motivos', () => {
    expect(calcularTotalesNotaDebito(VALIDA.motivos, 15)).toEqual({
      subtotalSinImpuestos: 15.5, totalDescuento: 0, totalIce: 0, totalIva: 2.33, totalIrbpnr: 0, importeTotal: 17.83,
    });
    expect(calcularTotalesNotaDebito([], null).importeTotal).toBe(0);
    expect(calcularTotalesNotaDebito([{ clave: 1, razon: 'x', valor: null }], 0).importeTotal).toBe(0);
  });

  it('deberia aceptar una nota completa sin pedir el motivo general', () => {
    expect(validarNotaDebito(VALIDA, HOY)).toEqual([]);
  });

  it('deberia exigir motivos, IVA y los datos de la factura', () => {
    const errores = validarNotaDebito({ ...VALIDA, motivos: [], impuesto: null, documento: { numero: 'x', fecha: '2026-12-18', motivo: '' } }, HOY);
    expect(errores).toEqual([ERROR_NUMERO_DOCUMENTO, ERROR_FECHA_FUTURA, ERROR_SIN_MOTIVOS, ERROR_SIN_IVA]);
  });

  it('deberia revisar la razón y el valor de cada motivo', () => {
    const errores = validarNotaDebito({ ...VALIDA, motivos: [{ clave: 1, razon: ' ', valor: 0 }] }, HOY);
    expect(errores).toEqual(['Motivo 1: escribe la razón del cobro.', 'Motivo 1: el valor debe ser mayor que cero.']);
  });
});
