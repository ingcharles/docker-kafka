import { validarAdicionales } from '../factura/factura';
import { validarIdentificacion } from '../identificacion/identificacion';
import { PATRON_NUMERO_DOCUMENTO } from '../nota-credito/nota-credito';
import type { BorradorGuiaRemision } from './interfaces/borrador-guia-remision';
import type { DestinatarioGuia } from './interfaces/destinatario-guia';
import type { DetalleGuia } from './interfaces/detalle-guia';
import type { TransporteGuia } from './interfaces/transporte-guia';

/** Placa que documenta el SRI (Tabla 29) cuando el traslado no usa vehículo; el esquema exige siempre una. */
export const PLACA_SIN_VEHICULO = 'ZZZ9999';

export const ERROR_SIN_DESTINATARIOS = 'Agrega al menos un destinatario.';

export const PATRON_ESTABLECIMIENTO_DESTINO = /^\d{3}$/;
export const PATRON_AUTORIZACION_SUSTENTO = /^\d{10,49}$/;
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const MAXIMO_PLACA = 20;
const MAXIMO_DOCUMENTO_ADUANERO = 20;
const MAXIMO_TEXTO_LIBRE = 300;

export const TRANSPORTE_INICIAL: Omit<TransporteGuia, 'fechaInicio' | 'fechaFin'> = {
  razonSocial: '', tipoIdentificacion: '', identificacion: '', placa: '', direccionPartida: '',
};

/** El transporte con el que empieza la guía: sale y llega hoy (el SRI toma el inicio como la fecha de emisión). */
export function armarTransporteInicial(hoy: string): TransporteGuia {
  return { ...TRANSPORTE_INICIAL, fechaInicio: hoy, fechaFin: hoy };
}

export const DESTINATARIO_VACIO: Omit<DestinatarioGuia, 'clave'> = {
  identificacion: '', razonSocial: '', direccion: '', motivoTraslado: '', correo: '', ruta: '', codigoEstablecimientoDestino: '',
  documentoAduanero: '', tipoDocumentoSustento: '', numeroDocumentoSustento: '', autorizacionDocumentoSustento: '', fechaDocumentoSustento: '',
  detalles: [],
};

export const DETALLE_VACIO: Omit<DetalleGuia, 'clave'> = { codigoPrincipal: '', descripcion: '', cantidad: null };

/** Cuántos bienes (suma de cantidades) lleva la guía en total. */
export function contarBienes(destinatarios: readonly DestinatarioGuia[]): number {
  return destinatarios.flatMap((destinatario) => destinatario.detalles).reduce((suma, detalle) => suma + (detalle.cantidad ?? 0), 0);
}

/** `hoy` es `aaaa-mm-dd` en hora de Ecuador. */
export function validarTransporte(transporte: TransporteGuia, hoy: string): string[] {
  const errores = [...validarIdentificacion(transporte.tipoIdentificacion, transporte.identificacion).map((error) => `Transportista: ${error}`)];
  if (!transporte.razonSocial.trim()) errores.push('Transportista: escribe la razón social o el nombre.');
  if (!transporte.direccionPartida.trim()) errores.push('Escribe la dirección de partida.');
  else if (transporte.direccionPartida.trim().length > MAXIMO_TEXTO_LIBRE) errores.push(`La dirección de partida admite hasta ${MAXIMO_TEXTO_LIBRE} caracteres.`);
  if (!transporte.placa.trim()) errores.push(`Escribe la placa del vehículo (${PLACA_SIN_VEHICULO} si no usa vehículo).`);
  else if (transporte.placa.trim().length > MAXIMO_PLACA) errores.push(`La placa admite hasta ${MAXIMO_PLACA} caracteres.`);
  if (transporte.fechaInicio.trim() !== hoy) errores.push('El traslado empieza hoy: el SRI toma esa fecha como la de emisión de la guía.');
  if (!FECHA_ISO.test(transporte.fechaFin.trim())) errores.push('Elige la fecha en que termina el traslado.');
  else if (transporte.fechaFin.trim() < transporte.fechaInicio.trim()) errores.push('El traslado no puede terminar antes de empezar.');
  return errores;
}

function validarDetalles(detalles: readonly DetalleGuia[], prefijo: string): string[] {
  if (detalles.length === 0) return [`${prefijo}: agrega al menos un bien a trasladar.`];
  return detalles.flatMap((detalle, indice) => {
    const etiqueta = `${prefijo}, bien ${indice + 1}`;
    const errores: string[] = [];
    if (!detalle.codigoPrincipal.trim()) errores.push(`${etiqueta}: escribe el código.`);
    if (!detalle.descripcion.trim()) errores.push(`${etiqueta}: escribe la descripción.`);
    if (detalle.cantidad === null || detalle.cantidad <= 0) errores.push(`${etiqueta}: la cantidad debe ser mayor que cero.`);
    return errores;
  });
}

/** El comprobante que sustenta el traslado es opcional, pero si se empieza a llenar se exige completo en lo que el SRI valida. */
function validarSustento(destinatario: DestinatarioGuia, prefijo: string, hoy: string): string[] {
  const { tipoDocumentoSustento, numeroDocumentoSustento, autorizacionDocumentoSustento, fechaDocumentoSustento } = destinatario;
  const errores: string[] = [];
  const hayDatos = [tipoDocumentoSustento, numeroDocumentoSustento, autorizacionDocumentoSustento, fechaDocumentoSustento].some((valor) => valor.trim() !== '');
  if (hayDatos) {
    if (!tipoDocumentoSustento) errores.push(`${prefijo}: elige el tipo del comprobante de sustento.`);
    if (!PATRON_NUMERO_DOCUMENTO.test(numeroDocumentoSustento.trim())) errores.push(`${prefijo}: el número del comprobante de sustento es de la forma 001-001-000000123.`);
  }
  if (autorizacionDocumentoSustento.trim() && !PATRON_AUTORIZACION_SUSTENTO.test(autorizacionDocumentoSustento.trim())) {
    errores.push(`${prefijo}: la autorización del comprobante de sustento tiene de 10 a 49 dígitos.`);
  }
  if (fechaDocumentoSustento.trim() && !FECHA_ISO.test(fechaDocumentoSustento.trim())) errores.push(`${prefijo}: la fecha del comprobante de sustento no es válida.`);
  else if (fechaDocumentoSustento.trim() > hoy) errores.push(`${prefijo}: la fecha del comprobante de sustento no puede ser posterior a hoy.`);
  return errores;
}

function validarDestinatario(destinatario: DestinatarioGuia, indice: number, hoy: string): string[] {
  const prefijo = `Destinatario ${indice + 1}`;
  const errores: string[] = [];
  if (!destinatario.identificacion.trim()) errores.push(`${prefijo}: escribe la identificación.`);
  if (!destinatario.razonSocial.trim()) errores.push(`${prefijo}: escribe la razón social o el nombre.`);
  if (!destinatario.direccion.trim()) errores.push(`${prefijo}: escribe la dirección de destino.`);
  if (!destinatario.motivoTraslado.trim()) errores.push(`${prefijo}: escribe el motivo del traslado.`);
  else if (destinatario.motivoTraslado.trim().length > MAXIMO_TEXTO_LIBRE) errores.push(`${prefijo}: el motivo admite hasta ${MAXIMO_TEXTO_LIBRE} caracteres.`);
  if (destinatario.ruta.trim().length > MAXIMO_TEXTO_LIBRE) errores.push(`${prefijo}: la ruta admite hasta ${MAXIMO_TEXTO_LIBRE} caracteres.`);
  if (destinatario.documentoAduanero.trim().length > MAXIMO_DOCUMENTO_ADUANERO) errores.push(`${prefijo}: el documento aduanero admite hasta ${MAXIMO_DOCUMENTO_ADUANERO} caracteres.`);
  if (destinatario.codigoEstablecimientoDestino.trim() && !PATRON_ESTABLECIMIENTO_DESTINO.test(destinatario.codigoEstablecimientoDestino.trim())) {
    errores.push(`${prefijo}: el establecimiento de destino tiene 3 dígitos.`);
  }
  return [...errores, ...validarSustento(destinatario, prefijo, hoy), ...validarDetalles(destinatario.detalles, prefijo)];
}

/** `hoy` es `aaaa-mm-dd` en hora de Ecuador. */
export function validarGuiaRemision(borrador: BorradorGuiaRemision, hoy: string): string[] {
  const errores = validarTransporte(borrador.transporte, hoy);
  if (borrador.destinatarios.length === 0) return [...errores, ERROR_SIN_DESTINATARIOS];
  errores.push(...borrador.destinatarios.flatMap((destinatario, indice) => validarDestinatario(destinatario, indice, hoy)));
  return [...errores, ...validarAdicionales(borrador.adicionales)];
}
