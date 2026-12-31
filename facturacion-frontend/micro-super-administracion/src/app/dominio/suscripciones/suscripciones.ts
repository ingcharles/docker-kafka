import { formatearDinero, formatearFecha, redondearDinero } from '@facturacion-frontend/comun';
import type { EmpresaRegistrada } from '../empresas/interfaces/empresa-registrada';
import type { EmisorPlanes } from './interfaces/emisor-planes';
import type { NuevaSuscripcion } from './interfaces/nueva-suscripcion';
import type { NuevoPago } from './interfaces/nuevo-pago';
import type { Suscripcion } from './interfaces/suscripcion';
import type { EstadoSuscripcion } from './tipos/estado-suscripcion';

export const PATRON_CODIGO_TRES_DIGITOS = /^\d{3}$/;
export const PATRON_IMPORTE = /^\d{1,10}([.,]\d{1,2})?$/;
export const ERROR_ESTABLECIMIENTO = 'El establecimiento son 3 dígitos.';
export const ERROR_PUNTO_EMISION = 'El punto de emisión son 3 dígitos.';
export const ERROR_IMPORTE = 'Escribe un importe con hasta dos decimales.';
export const ERROR_EMPRESA = 'Elige la empresa.';
export const ERROR_PLAN = 'Elige el plan.';
export const ERROR_FORMA_PAGO = 'Elige la forma de pago.';
export const ERROR_SIN_VALOR = 'El pago debe ser mayor que cero.';
export const ERROR_FECHA_PAGO_FUTURA = 'La fecha del pago no puede ser posterior a hoy.';

const TEXTO_ESTADO: Readonly<Record<EstadoSuscripcion, string>> = {
  PENDIENTE_PAGO: 'Pendiente de pago',
  ACTIVA: 'Activa',
  ANULADA: 'Anulada',
};
/** Una suscripción sin establecimiento cubre todos los de la empresa. */
export const TEXTO_TODA_LA_EMPRESA = 'Toda la empresa';
export const AVISO_EMPRESA_QUE_FACTURA =
  'Esta empresa es la que factura los planes. Puedes suscribirla: sus comprobantes descontarán cupo mientras la suscripción esté vigente; las facturas con las que se cobran los planes no descuentan.';
const TEXTO_VENCIDA = 'Vencida';
const TEXTO_SIN_ACTIVAR = 'Sin activar';
/** Una fecha sola se lee a mediodía para que la zona horaria no la corra al día anterior. */
const HORA_DE_LECTURA = 'T12:00:00Z';

export const OPCIONES_ESTADO_SUSCRIPCION = Object.entries(TEXTO_ESTADO).map(([valor, texto]) => ({ valor, texto }));

export function describirDia(dia: string): string {
  return formatearFecha(`${dia}${HORA_DE_LECTURA}`);
}

/** Una activa cuya vigencia ya pasó se muestra vencida. */
export function describirEstado(suscripcion: Suscripcion, hoy: string): string {
  const vencida = suscripcion.estado === 'ACTIVA' && suscripcion.vigenteHasta !== null && suscripcion.vigenteHasta < hoy;
  return vencida ? TEXTO_VENCIDA : TEXTO_ESTADO[suscripcion.estado];
}

export function describirCupo({ consumidos, comprobantesIncluidos }: Suscripcion): string {
  return comprobantesIncluidos === null ? `${consumidos} (sin tope)` : `${consumidos} de ${comprobantesIncluidos}`;
}

export function describirVigencia({ vigenteDesde, vigenteHasta }: Suscripcion): string {
  return vigenteDesde === null || vigenteHasta === null ? TEXTO_SIN_ACTIVAR : `${describirDia(vigenteDesde)} – ${describirDia(vigenteHasta)}`;
}

/** `"11,50"` → `11.5`; vacío es cero. */
export function convertirAImporte(texto: string): number {
  return texto.trim() === '' ? 0 : Number(texto.trim().replace(',', '.'));
}

export function validarNuevaSuscripcion(datos: NuevaSuscripcion): string[] {
  const errores: string[] = [];
  if (datos.ruc === '') {
    errores.push(ERROR_EMPRESA);
  }
  if (datos.planCodigo === '') {
    errores.push(ERROR_PLAN);
  }
  if (datos.establecimiento !== '' && !PATRON_CODIGO_TRES_DIGITOS.test(datos.establecimiento)) {
    errores.push(ERROR_ESTABLECIMIENTO);
  }
  return errores;
}

/** El pago puede ser parcial, pero no pasar del saldo; la retención también lo cubre. `hoy` es `aaaa-mm-dd` en hora de Ecuador. */
export function validarPago(pago: NuevoPago, saldo: number, hoy: string): string[] {
  if (pago.formaPago === '') {
    return [ERROR_FORMA_PAGO];
  }
  if (pago.pagadoEn > hoy) {
    return [ERROR_FECHA_PAGO_FUTURA];
  }
  const aporte = redondearDinero(convertirAImporte(pago.valor) + convertirAImporte(pago.valorRetenido));
  if (!(aporte > 0)) {
    return [ERROR_SIN_VALOR];
  }
  return aporte > saldo ? [`El pago supera el saldo pendiente (${formatearDinero(saldo)}).`] : [];
}

/** Copia de la empresa registrada con el punto desde el que facturará los planes. */
export function armarEmisor(empresa: EmpresaRegistrada, establecimiento: string, puntoEmision: string): EmisorPlanes {
  return {
    ruc: empresa.ruc,
    razonSocial: empresa.razonSocial,
    nombreComercial: empresa.nombreComercial || null,
    direccionMatriz: empresa.direccionMatriz,
    obligadoContabilidad: empresa.obligadoContabilidad,
    contribuyenteEspecial: empresa.contribuyenteEspecial,
    numeroContribuyenteEspecial: empresa.numeroContribuyenteEspecial,
    esGranContribuyente: empresa.esGranContribuyente,
    numeroResolucionGranContribuyente: empresa.numeroResolucionGranContribuyente,
    agenteRetencion: empresa.agenteRetencion,
    regimenRimpe: empresa.regimenRimpe,
    ambiente: empresa.ambiente,
    establecimiento,
    puntoEmision,
  };
}
