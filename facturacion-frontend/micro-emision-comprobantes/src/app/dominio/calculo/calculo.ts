// Totales de un comprobante calculados igual que comprobantes-service (ConstructorDetalles), para que los pagos que
// propone la pantalla cuadren al centavo con el importe total que calcula el servidor (si no, responde PAGOS_NO_CUADRAN).
// Se calcula con enteros escalados (BigInt), nunca con decimales flotantes: 0,1 + 0,2 no da 0,3 en coma flotante.

/** Código del impuesto (Tabla 16 del SRI). */
export const IMPUESTO_IVA = '2';
export const IMPUESTO_ICE = '3';
export const IMPUESTO_IRBPNR = '5';

/** PORCENTAJE: valor = base × tarifa / 100. ESPECIFICA: USD por unidad, valor = cantidad × tarifa. */
export type TipoTarifa = 'PORCENTAJE' | 'ESPECIFICA';

export interface ImpuestoLinea {
  readonly codigo: string;
  readonly codigoPorcentaje: string;
  readonly tipoTarifa: TipoTarifa;
  readonly tarifa: number;
}

export interface LineaCalculable {
  readonly cantidad: number;
  readonly precioUnitario: number;
  readonly descuento: number;
  readonly impuestos: readonly ImpuestoLinea[];
}

/** Montos en dólares, ya redondeados a 2 decimales como se imprimen en el XML. */
export interface TotalesComprobante {
  readonly subtotalSinImpuestos: number;
  readonly totalDescuento: number;
  readonly totalIva: number;
  readonly totalIce: number;
  readonly totalIrbpnr: number;
  readonly importeTotal: number;
}

/** El XSD admite hasta 6 decimales en cantidad, precio y descuento. */
const DECIMALES_ENTRADA = 6;
const ESCALA_ENTRADA = 10n ** BigInt(DECIMALES_ENTRADA);
/** cantidad × precio: 12 decimales. */
const ESCALA_BASE = ESCALA_ENTRADA * ESCALA_ENTRADA;
const CENTAVOS_POR_DOLAR = 100n;
const CIEN = 100n;
/** Para pasar de base × tarifa (12 + 6 decimales, en porcentaje) a centavos. */
const DIVISOR_PORCENTAJE = (ESCALA_BASE * ESCALA_ENTRADA * CIEN) / CENTAVOS_POR_DOLAR;
/** Para pasar de cantidad × tarifa (6 + 6 decimales) a centavos. */
const DIVISOR_ESPECIFICA = ESCALA_BASE / CENTAVOS_POR_DOLAR;
/** De centavos a la escala de la base. */
const CENTAVOS_A_BASE = ESCALA_BASE / CENTAVOS_POR_DOLAR;

function escalar(valor: number): bigint {
  return BigInt(Math.round(valor * Number(ESCALA_ENTRADA)));
}

/** Redondeo HALF_UP de un entero no negativo (el de BigDecimal en el servidor). */
function redondearDivision(dividendo: bigint, divisor: bigint): bigint {
  return (dividendo + divisor / 2n) / divisor;
}

function aDolares(centavos: bigint): number {
  return Number(centavos) / Number(CENTAVOS_POR_DOLAR);
}

/** Base de la línea (cantidad × precio − descuento) con 12 decimales, sin redondear: así la deja el servidor. */
function calcularBase(linea: LineaCalculable): bigint {
  return escalar(linea.cantidad) * escalar(linea.precioUnitario) - escalar(linea.descuento) * ESCALA_ENTRADA;
}

/** Valor en centavos de un impuesto que no es IVA (ICE o IRBPNR). */
function calcularNoIva(impuesto: ImpuestoLinea, base: bigint, cantidad: number): bigint {
  if (impuesto.tipoTarifa === 'ESPECIFICA') {
    return redondearDivision(escalar(cantidad) * escalar(impuesto.tarifa), DIVISOR_ESPECIFICA);
  }
  return redondearDivision(base * escalar(impuesto.tarifa), DIVISOR_PORCENTAJE);
}

interface ValoresLinea {
  readonly base: bigint;
  readonly iva: bigint;
  readonly ice: bigint;
  readonly irbpnr: bigint;
}

/** El IVA se calcula sobre la base más el ICE (art. 58 LRTI); el IRBPNR no entra en esa base. */
function calcularLinea(linea: LineaCalculable): ValoresLinea {
  const base = calcularBase(linea);
  let ice = 0n;
  let irbpnr = 0n;
  for (const impuesto of linea.impuestos) {
    if (impuesto.codigo === IMPUESTO_ICE) {
      ice += calcularNoIva(impuesto, base, linea.cantidad);
    } else if (impuesto.codigo === IMPUESTO_IRBPNR) {
      irbpnr += calcularNoIva(impuesto, base, linea.cantidad);
    }
  }
  const baseIva = base + ice * CENTAVOS_A_BASE;
  const iva = linea.impuestos
    .filter((impuesto) => impuesto.codigo === IMPUESTO_IVA)
    .reduce((suma, impuesto) => suma + redondearDivision(baseIva * escalar(impuesto.tarifa), DIVISOR_PORCENTAJE), 0n);
  return { base, iva, ice, irbpnr };
}

/** El descuento no puede superar cantidad × precio: comparación exacta, sin redondear. */
export function superaElValorDeLaLinea(linea: LineaCalculable): boolean {
  return calcularBase(linea) < 0n;
}

/** Subtotal de una línea en dólares (2 decimales), para mostrarlo en la pantalla. */
export function calcularSubtotalLinea(linea: LineaCalculable): number {
  return aDolares(redondearDivision(calcularBase(linea), CENTAVOS_A_BASE));
}

export function calcularTotales(lineas: readonly LineaCalculable[]): TotalesComprobante {
  const valores = lineas.map(calcularLinea);
  const sumar = (campo: keyof ValoresLinea) => valores.reduce((suma, linea) => suma + linea[campo], 0n);
  const base = sumar('base');
  const impuestos = sumar('iva') + sumar('ice') + sumar('irbpnr');
  const descuento = lineas.reduce((suma, linea) => suma + escalar(linea.descuento), 0n);
  return {
    subtotalSinImpuestos: aDolares(redondearDivision(base, CENTAVOS_A_BASE)),
    totalDescuento: aDolares(redondearDivision(descuento, ESCALA_ENTRADA / CENTAVOS_POR_DOLAR)),
    totalIva: aDolares(sumar('iva')),
    totalIce: aDolares(sumar('ice')),
    totalIrbpnr: aDolares(sumar('irbpnr')),
    importeTotal: aDolares(redondearDivision(base + impuestos * CENTAVOS_A_BASE, CENTAVOS_A_BASE)),
  };
}
