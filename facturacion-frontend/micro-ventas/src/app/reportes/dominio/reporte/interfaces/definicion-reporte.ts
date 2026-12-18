import type { ServicioReporte } from '../tipos/servicio-reporte';
import type { ColumnaReporte } from './columna-reporte';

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
  /** Título del total que trae la respuesta junto a la página (la valoración: valor total del inventario); sin él no hay total. */
  readonly etiquetaTotal?: string;
  readonly columnas: readonly ColumnaReporte[];
}
