// Qué es un reporte y qué filtros admite. Dominio puro: sin Angular ni acceso a la API. Cada reporte es una definición
// (ver catalogo-reportes): una sola pantalla sirve a todos, que se distinguen por sus datos y no por un `if`.
import { TIPOS_COMPROBANTE, type TipoComprobante } from '@facturacion-frontend/comun';

export type ServicioReporte = 'comprobantes' | 'inventario';

export const AGRUPACIONES = ['DIA', 'MES'] as const;
export type Agrupacion = (typeof AGRUPACIONES)[number];

export { TIPOS_COMPROBANTE, type TipoComprobante };

/** Con qué tipo abre el reporte: el que la API toma por defecto cuando no se indica ninguno. */
export const TIPO_COMPROBANTE_POR_DEFECTO: TipoComprobante = 'FACTURA';

/** Cómo se muestra el valor de una columna. */
export type FormatoColumna = 'texto' | 'entero' | 'cantidad' | 'dinero' | 'porcentaje' | 'fechaHora';

export interface ColumnaReporte {
  readonly titulo: string;
  /** Campo del JSON de la API que trae el valor. */
  readonly campo: string;
  readonly formato: FormatoColumna;
}

export interface DefinicionReporte {
  readonly id: string;
  readonly etiqueta: string;
  readonly descripcion: string;
  readonly servicio: ServicioReporte;
  /** Ruta bajo la raíz del servicio, por ejemplo `/reportes/ventas`. */
  readonly ruta: string;
  /** Pide `desde` y `hasta` (el rango máximo lo valida la API). */
  readonly usaRango: boolean;
  readonly usaAgrupacion: boolean;
  readonly usaTipo: boolean;
  /** Acepta acotar por establecimiento y punto de emisión. */
  readonly usaSede: boolean;
  /** Dónde viene la página: en la raíz de la respuesta o dentro de `items` (la valoración trae además un total). */
  readonly listaEn: 'raiz' | 'items';
  readonly columnas: readonly ColumnaReporte[];
}

export interface FiltrosReporte {
  desde: string;
  hasta: string;
  agrupar: Agrupacion;
  tipo: string;
  establecimiento: string;
  puntoEmision: string;
}

/** Máximo de días entre `desde` y `hasta`, ambos incluidos (lo mismo que valida la API). */
export const DIAS_MAXIMOS_RANGO = 366;
const MILISEGUNDOS_POR_DIA = 86_400_000;
const PATRON_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const PATRON_CODIGO_SEDE = /^\d{3}$/;
const LARGO_FECHA_MES = 7;
const DIA_PRIMERO = '-01';

export const ERROR_FECHAS = 'Indica la fecha desde y la fecha hasta.';
export const ERROR_ORDEN_FECHAS = 'La fecha hasta no puede ser anterior a la fecha desde.';
export const ERROR_RANGO_LARGO = `El rango no puede pasar de ${DIAS_MAXIMOS_RANGO} días.`;
export const ERROR_SEDE = 'El establecimiento y el punto de emisión son de 3 dígitos, por ejemplo 001.';
export const ERROR_PUNTO_SIN_ESTABLECIMIENTO = 'Para acotar a un punto de emisión indica primero su establecimiento.';

/** Del primer día del mes a hoy: el rango con el que abre cada reporte. `hoy` es `aaaa-mm-dd`. */
export function armarFiltrosIniciales(hoy: string): FiltrosReporte {
  return {
    desde: `${hoy.slice(0, LARGO_FECHA_MES)}${DIA_PRIMERO}`,
    hasta: hoy,
    agrupar: 'DIA',
    tipo: TIPO_COMPROBANTE_POR_DEFECTO,
    establecimiento: '',
    puntoEmision: '',
  };
}

function contarDias(desde: string, hasta: string): number {
  return Math.round((Date.parse(hasta) - Date.parse(desde)) / MILISEGUNDOS_POR_DIA) + 1;
}

/** Avisa antes de llamar a la API lo mismo que ella rechazaría; solo valida lo que el reporte usa. */
export function validarFiltros(definicion: DefinicionReporte, filtros: FiltrosReporte): string[] {
  const errores: string[] = [];
  if (definicion.usaRango) {
    if (!PATRON_FECHA.test(filtros.desde) || !PATRON_FECHA.test(filtros.hasta)) {
      errores.push(ERROR_FECHAS);
    } else if (filtros.hasta < filtros.desde) {
      errores.push(ERROR_ORDEN_FECHAS);
    } else if (contarDias(filtros.desde, filtros.hasta) > DIAS_MAXIMOS_RANGO) {
      errores.push(ERROR_RANGO_LARGO);
    }
  }
  if (definicion.usaSede) {
    const { establecimiento, puntoEmision } = filtros;
    if ((establecimiento !== '' && !PATRON_CODIGO_SEDE.test(establecimiento)) || (puntoEmision !== '' && !PATRON_CODIGO_SEDE.test(puntoEmision))) {
      errores.push(ERROR_SEDE);
    } else if (puntoEmision !== '' && establecimiento === '') {
      errores.push(ERROR_PUNTO_SIN_ESTABLECIMIENTO);
    }
  }
  return errores;
}

/** Los parámetros de la API: solo los que el reporte usa y que tienen valor. */
export function armarParametrosApi(definicion: DefinicionReporte, filtros: FiltrosReporte): Record<string, string> {
  const parametros: Record<string, string> = {};
  if (definicion.usaRango) {
    parametros['desde'] = filtros.desde;
    parametros['hasta'] = filtros.hasta;
  }
  if (definicion.usaAgrupacion) {
    parametros['agrupar'] = filtros.agrupar;
  }
  if (definicion.usaTipo && filtros.tipo !== '') {
    parametros['tipo'] = filtros.tipo;
  }
  if (definicion.usaSede && filtros.establecimiento !== '') {
    parametros['establecimiento'] = filtros.establecimiento;
    if (filtros.puntoEmision !== '') {
      parametros['puntoEmision'] = filtros.puntoEmision;
    }
  }
  return parametros;
}
