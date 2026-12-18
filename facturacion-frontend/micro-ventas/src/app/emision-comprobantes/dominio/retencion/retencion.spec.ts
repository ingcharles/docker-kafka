import { IDENTIFICACION_CONSUMIDOR_FINAL, TIPO_CONSUMIDOR_FINAL } from '../identificacion/identificacion';
import type { TarifaImpuesto } from '../tarifa/interfaces/tarifa-impuesto';
import type { BorradorRetencion } from './interfaces/borrador-retencion';
import type { CodigoRetencion } from './interfaces/codigo-retencion';
import type { DocumentoSustento } from './interfaces/documento-sustento';
import type { LineaRetencion } from './interfaces/linea-retencion';
import {
  ERROR_PERIODO_FISCAL, ERROR_SIN_DOCUMENTOS, ERROR_SUJETO_CONSUMIDOR_FINAL, IMPUESTO_RETENIDO_RENTA, admiteRango, ajustarImpuesto, ajustarLinea,
  armarClaveTarifa, armarPeriodoFiscal, calcularTotalRetenido, calcularValorImpuesto, calcularValorRetenido, leerClaveTarifa, sugerirBase, validarRetencion,
} from './retencion';

const HOY = '2026-12-18';
const IVA_15: TarifaImpuesto = { impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: 'IVA 15%', tarifa: 15, tipoTarifa: 'PORCENTAJE' };
const CODIGOS: readonly CodigoRetencion[] = [
  { impuestoCodigo: '2', codigo: '9', descripcion: 'Retención IVA 10%', porcentaje: 10, porcentajeMaximo: null },
  { impuestoCodigo: '2', codigo: '1', descripcion: 'Retención IVA 30%', porcentaje: 30, porcentajeMaximo: null },
];
const CODIGOS_RENTA: readonly CodigoRetencion[] = [
  { impuestoCodigo: '1', codigo: '303', descripcion: 'Honorarios profesionales', porcentaje: 10, porcentajeMaximo: null },
  { impuestoCodigo: '1', codigo: '338', descripcion: 'Banano', porcentaje: 1, porcentajeMaximo: 2 },
];
const LINEA_RENTA: LineaRetencion = { clave: 1, impuestoCodigo: '1', codigoRetencion: '303', base: 100, porcentaje: 10 };
const DOCUMENTO: DocumentoSustento = {
  clave: 1, codigoSustento: '01', tipoDocumento: '01', numero: '001-001-000000123', fecha: '2026-12-10', totalSinImpuestos: 100, importeTotal: 115,
  impuestos: [{ clave: 1, impuestoCodigo: '2', codigoPorcentaje: '4', base: 100, tarifa: 15 }],
  retenciones: [LINEA_RENTA],
};
const VALIDA: BorradorRetencion = {
  sujeto: { tipoIdentificacion: '05', identificacion: '1710034065', razonSocial: 'PROVEEDOR', direccion: '', correo: '' },
  periodoFiscal: '12/2026', parteRelacionada: false, documentos: [DOCUMENTO], adicionales: [],
};

describe('retención', () => {
  it('deberia calcular el valor retenido con base y porcentaje a centavos', () => {
    expect(calcularValorRetenido(100, 10)).toBe(10);
    expect(calcularValorRetenido(15, 30)).toBe(4.5);
    expect(calcularValorRetenido(33.33, 10)).toBe(3.33);
    expect(calcularValorRetenido(null, 10)).toBe(0);
    expect(calcularValorImpuesto(100, 15)).toBe(15);
  });

  it('deberia sumar lo retenido de todos los documentos', () => {
    const otro: DocumentoSustento = { ...DOCUMENTO, clave: 2, retenciones: [{ ...LINEA_RENTA, clave: 2, base: 15, porcentaje: 30 }] };
    expect(calcularTotalRetenido([DOCUMENTO, otro])).toBe(14.5);
    expect(calcularTotalRetenido([])).toBe(0);
  });

  it('deberia armar el período fiscal y la clave de tarifa', () => {
    expect(armarPeriodoFiscal('2026-12-18')).toBe('12/2026');
    expect(armarPeriodoFiscal('')).toBe('');
    expect(leerClaveTarifa(armarClaveTarifa('2', '4'))).toEqual({ impuestoCodigo: '2', codigoPorcentaje: '4' });
    expect(armarClaveTarifa('', '4')).toBe('');
    expect(leerClaveTarifa('')).toEqual({ impuestoCodigo: '', codigoPorcentaje: '' });
  });

  it('deberia sugerir la base según el impuesto retenido', () => {
    expect(sugerirBase(DOCUMENTO, IMPUESTO_RETENIDO_RENTA)).toBe(100);
    expect(sugerirBase(DOCUMENTO, '2')).toBe(15);
    expect(sugerirBase(DOCUMENTO, '6')).toBe(115);
    expect(sugerirBase(DOCUMENTO, '9')).toBeNull();
    expect(sugerirBase({ ...DOCUMENTO, impuestos: [] }, '2')).toBeNull();
  });

  it('deberia tomar el porcentaje del catálogo cuando el impuesto tiene códigos', () => {
    const sinCodigo: LineaRetencion = { clave: 1, impuestoCodigo: '2', codigoRetencion: '', base: 15, porcentaje: null };
    expect(ajustarLinea(sinCodigo, { ...sinCodigo, codigoRetencion: '1' }, CODIGOS, DOCUMENTO).porcentaje).toBe(30);
    expect(ajustarLinea(sinCodigo, { ...sinCodigo, codigoRetencion: '99', porcentaje: 5 }, CODIGOS, DOCUMENTO).porcentaje).toBeNull();
  });

  it('deberia dejar escribir el porcentaje de la renta, que no tiene códigos cargados', () => {
    const ajustada = ajustarLinea(LINEA_RENTA, { ...LINEA_RENTA, codigoRetencion: '304', porcentaje: 8 }, CODIGOS, DOCUMENTO);
    expect(ajustada).toMatchObject({ codigoRetencion: '304', porcentaje: 8 });
  });

  it('deberia tomar el porcentaje de un código de renta y dejar escribir el de un código con rango', () => {
    const sinCodigo: LineaRetencion = { clave: 1, impuestoCodigo: '1', codigoRetencion: '', base: 100, porcentaje: null };
    expect(ajustarLinea(sinCodigo, { ...sinCodigo, codigoRetencion: '303' }, CODIGOS_RENTA, DOCUMENTO).porcentaje).toBe(10);
    const conRango = ajustarLinea(sinCodigo, { ...sinCodigo, codigoRetencion: '338', porcentaje: 7 }, CODIGOS_RENTA, DOCUMENTO);
    expect(conRango.porcentaje).toBeNull();
    expect(ajustarLinea(conRango, { ...conRango, porcentaje: 1.5 }, CODIGOS_RENTA, DOCUMENTO).porcentaje).toBe(1.5);
    expect(admiteRango(CODIGOS_RENTA[1])).toBe(true);
    expect(admiteRango(CODIGOS_RENTA[0])).toBe(false);
  });

  it('deberia rechazar un porcentaje fuera del rango del código de renta', () => {
    const retenciones: LineaRetencion[] = [{ clave: 1, impuestoCodigo: '1', codigoRetencion: '338', base: 100, porcentaje: 3 }];
    const errores = validarRetencion({ ...VALIDA, documentos: [{ ...DOCUMENTO, retenciones }] }, HOY, CODIGOS_RENTA);
    expect(errores).toContain('Documento 1, retención 1: el porcentaje del código 338 va de 1 a 2.');
    const dentro = [{ ...retenciones[0], porcentaje: 1.5 }];
    expect(validarRetencion({ ...VALIDA, documentos: [{ ...DOCUMENTO, retenciones: dentro }] }, HOY, CODIGOS_RENTA)).toEqual([]);
  });

  it('deberia vaciar código y porcentaje al cambiar de impuesto y sugerir la base', () => {
    const cambiada = ajustarLinea(LINEA_RENTA, { ...LINEA_RENTA, impuestoCodigo: '2', base: null }, CODIGOS, DOCUMENTO);
    expect(cambiada).toMatchObject({ impuestoCodigo: '2', codigoRetencion: '', porcentaje: null, base: 15 });
    const conBase = ajustarLinea(LINEA_RENTA, { ...LINEA_RENTA, impuestoCodigo: '2', base: 40 }, CODIGOS, DOCUMENTO);
    expect(conBase.base).toBe(40);
  });

  it('deberia resolver la tarifa de un impuesto del documento desde el catálogo', () => {
    const impuesto = { clave: 1, impuestoCodigo: '2', codigoPorcentaje: '4', base: 10, tarifa: null };
    expect(ajustarImpuesto(impuesto, [IVA_15]).tarifa).toBe(15);
    expect(ajustarImpuesto({ ...impuesto, codigoPorcentaje: '' }, [IVA_15]).tarifa).toBeNull();
  });

  it('deberia aceptar una retención completa', () => {
    expect(validarRetencion(VALIDA, HOY, CODIGOS)).toEqual([]);
  });

  it('deberia rechazar al sujeto consumidor final, el período mal escrito y la falta de documentos', () => {
    const sujeto = { tipoIdentificacion: TIPO_CONSUMIDOR_FINAL, identificacion: IDENTIFICACION_CONSUMIDOR_FINAL, razonSocial: 'CONSUMIDOR FINAL', direccion: '', correo: '' };
    const errores = validarRetencion({ ...VALIDA, sujeto, periodoFiscal: '2026-12', documentos: [] }, HOY, CODIGOS);
    expect(errores).toEqual([ERROR_SUJETO_CONSUMIDOR_FINAL, ERROR_PERIODO_FISCAL, ERROR_SIN_DOCUMENTOS]);
  });

  it('deberia revisar cada dato del documento sustento', () => {
    const vacio: DocumentoSustento = {
      clave: 1, codigoSustento: '', tipoDocumento: '', numero: 'x', fecha: '2026-12-19', totalSinImpuestos: 100, importeTotal: 50, impuestos: [], retenciones: [],
    };
    const errores = validarRetencion({ ...VALIDA, documentos: [vacio] }, HOY, CODIGOS);
    expect(errores).toEqual([
      'Documento 1: elige el sustento tributario.',
      'Documento 1: elige el tipo de comprobante.',
      'Documento 1: el número es de la forma 001-001-000000123.',
      'Documento 1: la fecha de emisión no puede ser posterior a hoy.',
      'Documento 1: el importe total no puede ser menor que el total sin impuestos.',
      'Documento 1: agrega al menos un impuesto del documento.',
      'Documento 1: agrega al menos una retención.',
    ]);
  });

  it('deberia revisar los impuestos y las retenciones de un documento', () => {
    const documento: DocumentoSustento = {
      ...DOCUMENTO,
      impuestos: [{ clave: 1, impuestoCodigo: '', codigoPorcentaje: '', base: null, tarifa: null }],
      retenciones: [
        { clave: 1, impuestoCodigo: '', codigoRetencion: '', base: null, porcentaje: null },
        { clave: 2, impuestoCodigo: '2', codigoRetencion: '', base: 10, porcentaje: 10 },
        { clave: 3, impuestoCodigo: '2', codigoRetencion: '77', base: 0, porcentaje: 120 },
      ],
    };
    const errores = validarRetencion({ ...VALIDA, documentos: [documento] }, HOY, CODIGOS);
    expect(errores).toEqual([
      'Documento 1, impuesto 1: elige el impuesto y su tarifa.',
      'Documento 1, impuesto 1: escribe la base imponible.',
      'Documento 1, retención 1: elige el impuesto que se retiene.',
      'Documento 1, retención 1: la base debe ser mayor que cero.',
      'Documento 1, retención 1: el porcentaje a retener va de 0 a 100.',
      'Documento 1, retención 2: indica el código de retención.',
      'Documento 1, retención 3: el código 77 no está vigente para ese impuesto.',
      'Documento 1, retención 3: la base debe ser mayor que cero.',
      'Documento 1, retención 3: el porcentaje a retener va de 0 a 100.',
    ]);
  });
});
