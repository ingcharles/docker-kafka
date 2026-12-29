import { formatearDinero, formatearFecha, obtenerHoyEcuador } from '@facturacion-frontend/comun';
import type { ComprobanteListado } from './interfaces/comprobante-listado';
import type { FacturaEmitida } from './interfaces/factura-emitida';

export const CODIGO_FACTURA = '01';
export const AVISO_SIN_FACTURAS = 'No se encontró ninguna factura autorizada con ese dato. Puedes escribir sus datos abajo.';
const ESTADOS_AUTORIZADOS: readonly string[] = ['AUTORIZADO', 'NOTIFICADO'];
const IDENTIFICACION = /^\d{10,13}$/;
const PARTE_DE_NUMERO = /^[\d-]+$/;

/**
 * Los filtros de la API según lo escrito. Dígitos y guiones son cualquier parte del número de factura; si además pueden ser una
 * cédula o un RUC, se consulta por las dos cosas. Lo demás busca por el nombre del comprador.
 */
export function elegirFiltrosFactura(texto: string): readonly Record<string, string>[] {
  if (!PARTE_DE_NUMERO.test(texto)) {
    return [{ q: texto }];
  }
  const porNumero = { numero: texto };
  return IDENTIFICACION.test(texto) ? [porNumero, { identificacionComprador: texto }] : [porNumero];
}

export function convertirAFacturasEmitidas(filas: readonly ComprobanteListado[]): readonly FacturaEmitida[] {
  return filas
    .filter((fila) => ESTADOS_AUTORIZADOS.includes(fila.estado))
    .map((fila) => ({
      id: fila.id,
      numero: `${fila.establecimiento}-${fila.puntoEmision}-${fila.secuencial}`,
      fecha: obtenerHoyEcuador(new Date(fila.fechaEmision)),
      autorizacion: fila.numeroAutorizacion ?? '',
      tipoIdentificacion: fila.compradorTipoIdentificacion,
      identificacion: fila.compradorIdentificacion,
      razonSocial: fila.compradorRazonSocial,
      direccion: fila.compradorDireccion ?? '',
      correo: fila.compradorCorreo ?? '',
      importeTotal: fila.importeTotal,
    }));
}

export function describirFactura(factura: FacturaEmitida): string {
  return [factura.numero, formatearFecha(factura.fecha), factura.razonSocial, formatearDinero(factura.importeTotal)].join(' · ');
}
