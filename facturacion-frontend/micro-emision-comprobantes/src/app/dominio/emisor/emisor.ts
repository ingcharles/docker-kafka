// El emisor: la empresa activa (firma-electronica-service) y el punto de venta desde el que se emite.

export interface EmpresaEmisora {
  readonly id: string;
  readonly ruc: string;
  readonly razonSocial: string;
  readonly nombreComercial: string | null;
  readonly direccionMatriz: string;
  readonly obligadoContabilidad: boolean;
  readonly contribuyenteEspecial: boolean;
  readonly numeroContribuyenteEspecial: string | null;
  readonly esGranContribuyente: boolean;
  readonly numeroResolucionGranContribuyente: string | null;
  /** PRUEBAS o PRODUCCION (Tabla 4). */
  readonly ambiente: string;
  readonly establecimientoDefecto: string;
  readonly puntoEmisionDefecto: string;
}

export interface Establecimiento {
  readonly id: string;
  readonly codigo: string;
  readonly direccion: string;
}

export interface PuntoEmision {
  readonly id: string;
  readonly codigo: string;
  readonly descripcion: string | null;
}

export interface PuntoVenta {
  readonly establecimiento: Establecimiento;
  readonly puntoEmision: PuntoEmision;
}

export const AMBIENTE_PRODUCCION = 'PRODUCCION';
export const ERROR_SIN_EMPRESA = 'No hay una empresa activa. Elige una en la barra superior.';
export const ERROR_SIN_PUNTO_VENTA = 'Elige el establecimiento y el punto de emisión.';

/** El de la empresa por defecto si existe; si no, el primero. */
export function elegirPorCodigo<T extends { readonly codigo: string }>(opciones: readonly T[], codigo: string): T | null {
  return opciones.find((opcion) => opcion.codigo === codigo) ?? opciones[0] ?? null;
}

export function describirPuntoVenta(punto: PuntoVenta): string {
  return `${punto.establecimiento.codigo}-${punto.puntoEmision.codigo}`;
}
