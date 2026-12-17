import { IDENTIFICACION_CONSUMIDOR_FINAL, TIPO_CONSUMIDOR_FINAL } from '../identificacion/identificacion';
import { crearLineaManual } from '../linea/linea';
import type { TarifaImpuesto } from '../tarifa/interfaces/tarifa-impuesto';
import type { BorradorNotaCredito } from './interfaces/borrador-nota-credito';
import {
  ERROR_FECHA_DOCUMENTO, ERROR_FECHA_FUTURA, ERROR_MOTIVO, ERROR_NUMERO_DOCUMENTO, ERROR_SIN_LINEAS_NOTA, calcularTotalesNota, formatearFechaDocumento,
  validarNotaCredito,
} from './nota-credito';

const TARIFAS: TarifaImpuesto[] = [{ impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: 'IVA 15%', tarifa: 15, tipoTarifa: 'PORCENTAJE' }];
const HOY = '2026-12-17';

const VALIDA: BorradorNotaCredito = {
  comprador: {
    tipoIdentificacion: TIPO_CONSUMIDOR_FINAL, identificacion: IDENTIFICACION_CONSUMIDOR_FINAL, razonSocial: 'CONSUMIDOR FINAL', direccion: '', correo: '',
  },
  documento: { numero: '001-001-000000123', fecha: '2026-12-10', motivo: 'Devolución de mercadería' },
  lineas: [{ ...crearLineaManual(1, '4', TARIFAS), codigoPrincipal: 'A1', descripcion: 'Teclado', precioUnitario: 10 }],
  adicionales: [],
};

describe('nota de crédito', () => {
  it('deberia aceptar una nota completa y calcular sus totales como la factura', () => {
    expect(validarNotaCredito(VALIDA, HOY)).toEqual([]);
    expect(calcularTotalesNota(VALIDA.lineas).importeTotal).toBe(11.5);
  });

  it('deberia exigir el número, la fecha y el motivo del documento que corrige', () => {
    const errores = validarNotaCredito({ ...VALIDA, documento: { numero: '1-1-1', fecha: '', motivo: ' ' } }, HOY);
    expect(errores).toEqual([ERROR_NUMERO_DOCUMENTO, ERROR_FECHA_DOCUMENTO, ERROR_MOTIVO]);
  });

  it('deberia rechazar una fecha posterior a hoy y aceptar la de hoy', () => {
    expect(validarNotaCredito({ ...VALIDA, documento: { ...VALIDA.documento, fecha: '2026-12-18' } }, HOY)).toEqual([ERROR_FECHA_FUTURA]);
    expect(validarNotaCredito({ ...VALIDA, documento: { ...VALIDA.documento, fecha: HOY } }, HOY)).toEqual([]);
  });

  it('deberia pedir al menos una línea y revisar las que hay', () => {
    expect(validarNotaCredito({ ...VALIDA, lineas: [] }, HOY)).toEqual([ERROR_SIN_LINEAS_NOTA]);
    expect(validarNotaCredito({ ...VALIDA, lineas: [{ ...VALIDA.lineas[0], cantidad: 0 }] }, HOY)).toEqual(['Línea 1: la cantidad debe ser mayor que cero.']);
  });

  it('deberia revisar al comprador y los datos adicionales', () => {
    const errores = validarNotaCredito({ ...VALIDA, comprador: { ...VALIDA.comprador, razonSocial: '' }, adicionales: [{ clave: 1, nombre: 'Vendedor', valor: ' ' }] }, HOY);
    expect(errores).toHaveLength(2);
  });

  it('deberia dar la fecha del documento como la espera la API', () => {
    expect(formatearFechaDocumento('2026-12-08')).toBe('08/12/2026');
    expect(formatearFechaDocumento('08/12/2026')).toBe('');
    expect(formatearFechaDocumento('')).toBe('');
  });
});
