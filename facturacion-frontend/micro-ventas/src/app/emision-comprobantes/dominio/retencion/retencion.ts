import { redondearDinero } from '@facturacion-frontend/comun';
import { IMPUESTO_IVA } from '../calculo/calculo';
import { validarAdicionales, validarComprador } from '../factura/factura';
import { TIPO_CONSUMIDOR_FINAL } from '../identificacion/identificacion';
import { PATRON_NUMERO_DOCUMENTO } from '../nota-credito/nota-credito';
import { resolverImpuesto } from '../tarifa/tarifa';
import type { TarifaImpuesto } from '../tarifa/interfaces/tarifa-impuesto';
import type { BorradorRetencion } from './interfaces/borrador-retencion';
import type { CodigoRetencion } from './interfaces/codigo-retencion';
import type { DocumentoSustento } from './interfaces/documento-sustento';
import type { ImpuestoDocumento } from './interfaces/impuesto-documento';
import type { LineaRetencion } from './interfaces/linea-retencion';

/** Impuestos que se retienen (Tabla 16 de retenciones). */
export const IMPUESTO_RETENIDO_RENTA = '1';
export const IMPUESTO_RETENIDO_ISD = '6';

const CIEN = 100;
const SEPARADOR_CLAVE = '|';
export const PATRON_PERIODO_FISCAL = /^(0[1-9]|1[0-2])\/\d{4}$/;
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

export const ERROR_SUJETO_CONSUMIDOR_FINAL = 'La retención necesita al sujeto retenido identificado: no se emite a consumidor final.';
export const ERROR_PERIODO_FISCAL = 'El período fiscal es de la forma 12/2026.';
export const ERROR_SIN_DOCUMENTOS = 'Agrega al menos un documento sustento.';

export const LINEA_RETENCION_VACIA: Omit<LineaRetencion, 'clave'> = { impuestoCodigo: '', codigoRetencion: '', base: null, porcentaje: null };

/** `2026-12-18` → `12/2026`. */
export function armarPeriodoFiscal(fecha: string): string {
  const [anio, mes] = fecha.split('-');
  return anio && mes ? `${mes}/${anio}` : '';
}

/** Un mismo valor para elegir impuesto y porcentaje de tarifa en un solo combo. */
export function armarClaveTarifa(impuestoCodigo: string, codigoPorcentaje: string): string {
  return impuestoCodigo && codigoPorcentaje ? `${impuestoCodigo}${SEPARADOR_CLAVE}${codigoPorcentaje}` : '';
}

export function leerClaveTarifa(clave: string): { impuestoCodigo: string; codigoPorcentaje: string } {
  const [impuestoCodigo = '', codigoPorcentaje = ''] = clave.split(SEPARADOR_CLAVE);
  return { impuestoCodigo, codigoPorcentaje };
}

/** Valor del impuesto del documento: base por tarifa, a centavos. */
export function calcularValorImpuesto(base: number | null, tarifa: number | null): number {
  return redondearDinero(((base ?? 0) * (tarifa ?? 0)) / CIEN);
}

/** Valor retenido: base por porcentaje, a centavos; es lo que el servidor vuelve a calcular y exige (tolera un centavo). */
export function calcularValorRetenido(base: number | null, porcentaje: number | null): number {
  return redondearDinero(((base ?? 0) * (porcentaje ?? 0)) / CIEN);
}

export function calcularTotalRetenido(documentos: readonly DocumentoSustento[]): number {
  const centavos = documentos
    .flatMap((documento) => documento.retenciones)
    .reduce((suma, linea) => suma + Math.round(calcularValorRetenido(linea.base, linea.porcentaje) * CIEN), 0);
  return centavos / CIEN;
}

export function buscarCodigoRetencion(codigos: readonly CodigoRetencion[], impuestoCodigo: string, codigo: string): CodigoRetencion | undefined {
  return codigos.find((fila) => fila.impuestoCodigo === impuestoCodigo && fila.codigo === codigo);
}

/** El código admite varios porcentajes (el SRI publica un rango): se escribe uno entre el mínimo y el máximo. */
export function admiteRango(fila: CodigoRetencion): boolean {
  return fila.porcentajeMaximo !== null && fila.porcentajeMaximo > fila.porcentaje;
}

export function tieneCodigosCargados(codigos: readonly CodigoRetencion[], impuestoCodigo: string): boolean {
  return codigos.some((fila) => fila.impuestoCodigo === impuestoCodigo);
}

/**
 * Base que corresponde a cada impuesto según el documento: la renta se retiene sobre el subtotal sin impuestos, el IVA sobre el
 * IVA del documento y el ISD sobre el total. Es solo una sugerencia; null si no hay con qué calcularla.
 */
export function sugerirBase(documento: DocumentoSustento, impuestoCodigo: string): number | null {
  if (impuestoCodigo === IMPUESTO_RETENIDO_RENTA) return documento.totalSinImpuestos;
  if (impuestoCodigo === IMPUESTO_RETENIDO_ISD) return documento.importeTotal;
  if (impuestoCodigo !== IMPUESTO_IVA) return null;
  const ivas = documento.impuestos.filter((impuesto) => impuesto.impuestoCodigo === IMPUESTO_IVA);
  return ivas.length === 0 ? null : ivas.reduce((suma, impuesto) => suma + calcularValorImpuesto(impuesto.base, impuesto.tarifa), 0);
}

/**
 * Deja la retención coherente con el catálogo: al cambiar de impuesto se vacían el código y el porcentaje y se sugiere la base; con
 * un código del catálogo el porcentaje es el suyo (no se escribe), salvo que el código admita un rango, en cuyo caso lo escribe el
 * usuario (se vacía al cambiar de código); sin códigos cargados para el impuesto lo escribe el usuario.
 */
export function ajustarLinea(anterior: LineaRetencion, nueva: LineaRetencion, codigos: readonly CodigoRetencion[], documento: DocumentoSustento): LineaRetencion {
  if (nueva.impuestoCodigo !== anterior.impuestoCodigo) {
    return { ...nueva, codigoRetencion: '', porcentaje: null, base: nueva.base ?? sugerirBase(documento, nueva.impuestoCodigo) };
  }
  const fila = buscarCodigoRetencion(codigos, nueva.impuestoCodigo, nueva.codigoRetencion);
  if (fila && admiteRango(fila)) return { ...nueva, porcentaje: nueva.codigoRetencion === anterior.codigoRetencion ? nueva.porcentaje : null };
  if (fila) return { ...nueva, porcentaje: fila.porcentaje };
  return tieneCodigosCargados(codigos, nueva.impuestoCodigo) ? { ...nueva, porcentaje: null } : nueva;
}

/** Deja el impuesto del documento con la tarifa de su porcentaje en el catálogo. */
export function ajustarImpuesto(impuesto: ImpuestoDocumento, tarifas: readonly TarifaImpuesto[]): ImpuestoDocumento {
  const resuelto = resolverImpuesto(tarifas, impuesto.impuestoCodigo, impuesto.codigoPorcentaje);
  return { ...impuesto, tarifa: resuelto ? resuelto.tarifa : null };
}

function validarImpuestos(impuestos: readonly ImpuestoDocumento[], prefijo: string): string[] {
  if (impuestos.length === 0) return [`${prefijo}: agrega al menos un impuesto del documento.`];
  return impuestos.flatMap((impuesto, indice) => {
    const etiqueta = `${prefijo}, impuesto ${indice + 1}`;
    const errores: string[] = [];
    if (!impuesto.impuestoCodigo || !impuesto.codigoPorcentaje) errores.push(`${etiqueta}: elige el impuesto y su tarifa.`);
    if (impuesto.base === null || impuesto.base < 0) errores.push(`${etiqueta}: escribe la base imponible.`);
    return errores;
  });
}

function validarLineas(lineas: readonly LineaRetencion[], codigos: readonly CodigoRetencion[], prefijo: string): string[] {
  if (lineas.length === 0) return [`${prefijo}: agrega al menos una retención.`];
  return lineas.flatMap((linea, indice) => {
    const etiqueta = `${prefijo}, retención ${indice + 1}`;
    const errores: string[] = [];
    if (!linea.impuestoCodigo) errores.push(`${etiqueta}: elige el impuesto que se retiene.`);
    else if (!linea.codigoRetencion.trim()) errores.push(`${etiqueta}: indica el código de retención.`);
    else if (tieneCodigosCargados(codigos, linea.impuestoCodigo) && !buscarCodigoRetencion(codigos, linea.impuestoCodigo, linea.codigoRetencion)) {
      errores.push(`${etiqueta}: el código ${linea.codigoRetencion} no está vigente para ese impuesto.`);
    }
    if (linea.base === null || linea.base <= 0) errores.push(`${etiqueta}: la base debe ser mayor que cero.`);
    const fila = buscarCodigoRetencion(codigos, linea.impuestoCodigo, linea.codigoRetencion);
    if (linea.porcentaje === null || linea.porcentaje < 0 || linea.porcentaje > CIEN) errores.push(`${etiqueta}: el porcentaje a retener va de 0 a 100.`);
    else if (fila && admiteRango(fila) && fila.porcentajeMaximo !== null && (linea.porcentaje < fila.porcentaje || linea.porcentaje > fila.porcentajeMaximo)) {
      errores.push(`${etiqueta}: el porcentaje del código ${fila.codigo} va de ${fila.porcentaje} a ${fila.porcentajeMaximo}.`);
    }
    return errores;
  });
}

function validarDocumentoSustento(documento: DocumentoSustento, indice: number, hoy: string, codigos: readonly CodigoRetencion[]): string[] {
  const prefijo = `Documento ${indice + 1}`;
  const errores: string[] = [];
  if (!documento.codigoSustento) errores.push(`${prefijo}: elige el sustento tributario.`);
  if (!documento.tipoDocumento) errores.push(`${prefijo}: elige el tipo de comprobante.`);
  if (!PATRON_NUMERO_DOCUMENTO.test(documento.numero.trim())) errores.push(`${prefijo}: el número es de la forma 001-001-000000123.`);
  if (!FECHA_ISO.test(documento.fecha.trim())) errores.push(`${prefijo}: elige la fecha de emisión.`);
  else if (documento.fecha.trim() > hoy) errores.push(`${prefijo}: la fecha de emisión no puede ser posterior a hoy.`);
  if (documento.totalSinImpuestos === null || documento.totalSinImpuestos < 0) errores.push(`${prefijo}: escribe el total sin impuestos.`);
  if (documento.importeTotal === null || documento.importeTotal < 0) errores.push(`${prefijo}: escribe el importe total.`);
  else if (documento.totalSinImpuestos !== null && documento.importeTotal < documento.totalSinImpuestos) {
    errores.push(`${prefijo}: el importe total no puede ser menor que el total sin impuestos.`);
  }
  return [...errores, ...validarImpuestos(documento.impuestos, prefijo), ...validarLineas(documento.retenciones, codigos, prefijo)];
}

/** `hoy` es `aaaa-mm-dd` en hora de Ecuador. `codigos` son los del catálogo vigente: con ellos se revisa el código de cada retención. */
export function validarRetencion(borrador: BorradorRetencion, hoy: string, codigos: readonly CodigoRetencion[]): string[] {
  const errores = borrador.sujeto.tipoIdentificacion === TIPO_CONSUMIDOR_FINAL ? [ERROR_SUJETO_CONSUMIDOR_FINAL] : [];
  errores.push(...validarComprador(borrador.sujeto));
  if (!PATRON_PERIODO_FISCAL.test(borrador.periodoFiscal.trim())) errores.push(ERROR_PERIODO_FISCAL);
  if (borrador.documentos.length === 0) return [...errores, ERROR_SIN_DOCUMENTOS];
  errores.push(...borrador.documentos.flatMap((documento, indice) => validarDocumentoSustento(documento, indice, hoy, codigos)));
  return [...errores, ...validarAdicionales(borrador.adicionales)];
}
