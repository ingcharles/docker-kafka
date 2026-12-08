// Movimientos del kárdex (costo promedio ponderado; lo calcula la API). Dominio puro.
export const TIPOS_MOVIMIENTO = ['ENTRADA', 'SALIDA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO'] as const;
export type TipoMovimiento = (typeof TIPOS_MOVIMIENTO)[number];

export const ERROR_CANTIDAD = 'La cantidad debe ser mayor que cero.';
export const ERROR_COSTO = 'El costo unitario debe ser mayor que cero.';
export const ERROR_MOTIVO = 'Escribe el motivo del ajuste (conteo físico, merma…).';

export interface MovimientoKardex {
  readonly id: string;
  readonly tipoMovimiento: TipoMovimiento;
  readonly cantidad: number;
  readonly costoUnitario: number | null;
  readonly cantidadSaldo: number;
  readonly costoPromedioSaldo: number;
  readonly valorSaldo: number;
  readonly referenciaDocumento: string | null;
  readonly motivo: string | null;
  readonly creadoEn: string;
}

/** Compra o ingreso de mercadería: recalcula el costo promedio. */
export interface DatosEntrada {
  readonly cantidad: number | null;
  readonly costoUnitario: number | null;
  readonly referenciaDocumento: string;
  readonly motivo: string;
}

/** Corrección manual: suma o resta al costo promedio vigente. */
export interface DatosAjuste {
  readonly cantidad: number | null;
  readonly positivo: boolean;
  readonly motivo: string;
}

export interface FiltrosKardex {
  readonly tipoMovimiento?: TipoMovimiento;
  readonly desde?: string;
  readonly hasta?: string;
}

const NOMBRES: Record<TipoMovimiento, string> = {
  ENTRADA: 'Entrada',
  SALIDA: 'Salida',
  AJUSTE_POSITIVO: 'Ajuste (suma)',
  AJUSTE_NEGATIVO: 'Ajuste (resta)',
};

export function obtenerNombreMovimiento(tipo: TipoMovimiento): string {
  return NOMBRES[tipo];
}

function esPositivo(valor: number | null): boolean {
  return valor !== null && valor > 0;
}

export function validarEntrada(datos: DatosEntrada): string[] {
  const errores: string[] = [];
  if (!esPositivo(datos.cantidad)) {
    errores.push(ERROR_CANTIDAD);
  }
  if (!esPositivo(datos.costoUnitario)) {
    errores.push(ERROR_COSTO);
  }
  return errores;
}

export function validarAjuste(datos: DatosAjuste): string[] {
  const errores: string[] = [];
  if (!esPositivo(datos.cantidad)) {
    errores.push(ERROR_CANTIDAD);
  }
  if (datos.motivo.trim() === '') {
    errores.push(ERROR_MOTIVO);
  }
  return errores;
}
