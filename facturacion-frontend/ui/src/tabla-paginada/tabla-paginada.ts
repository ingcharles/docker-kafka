import { Component, computed, effect, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LIMITE_MAXIMO } from '@facturacion-frontend/comun';
import type { AccionTabla } from '../acciones-fila/interfaces/accion-tabla';
import { AccionesFila } from '../acciones-fila/acciones-fila';
import { Boton } from '../boton/boton';
import { descargarArchivo } from '../descarga/descarga';
import type { ListadoPaginado } from '../fachada-listado-paginado/tipos/listado-paginado';
import { generarSufijo } from '../identificador/identificador';
import { Selector } from '../selector/selector';
import type { OpcionSelector } from '../selector/interfaces/opcion-selector';
import type { ColumnaTabla } from './interfaces/columna-tabla';
import { Alerta } from '../alerta/alerta';

const TIPO_CSV = 'text/csv;charset=utf-8';
const EXTENSION_CSV = '.csv';
const TAMANOS_PAGINA = [10, 20, 50, 100, LIMITE_MAXIMO];

/**
 * Tabla común de todos los listados: paginador, tamaño de página, orden, estados de carga, error y vacío, y la
 * exportación a CSV (baja las páginas de la API una tras otra). Las pantallas solo declaran sus columnas. Cada control
 * lleva `id` (derivado de `identificador`) y `aria-label`.
 */
@Component({
  selector: 'ui-tabla-paginada',
  imports: [Alerta, AccionesFila, Boton, ReactiveFormsModule, Selector],
  templateUrl: './tabla-paginada.html',
})
export class TablaPaginada<T> {
  readonly fachada = input.required<ListadoPaginado<T>>();
  readonly columnas = input.required<readonly ColumnaTabla<T>[]>();
  readonly titulo = input('');
  readonly nombreArchivo = input('exportacion');
  readonly textoVacio = input('No hay registros.');
  readonly puedeExportar = input(true);
  readonly acciones = input<readonly AccionTabla<T>[]>([]);
  /** Parte propia de los `id` de la tabla (`tbl-…`) y de sus botones y selector; si no se indica se genera uno único. */
  readonly identificador = input<string>();

  protected readonly hayTotales = computed(() => this.columnas().some((columna) => columna.total));
  private readonly generado = generarSufijo('tbl');
  protected readonly base = computed(() => this.identificador() ?? this.generado);
  protected readonly etiquetaTabla = computed(() => this.titulo() || this.nombreArchivo());

  protected readonly opcionesTamano: readonly OpcionSelector[] = TAMANOS_PAGINA.map((tamano) => ({ valor: String(tamano), texto: String(tamano) }));
  protected readonly tamano = new FormControl(String(TAMANOS_PAGINA[0]), { nonNullable: true });

  constructor() {
    // El control sigue al límite de la fachada y, al cambiarlo el usuario, se pide la página con el nuevo tamaño.
    effect(() => this.tamano.setValue(String(this.fachada().limite()), { emitEvent: false }));
    this.tamano.valueChanges.pipe(takeUntilDestroyed()).subscribe((valor) => void this.fachada().cambiarLimite(Number(valor)));
  }

  protected async exportar(): Promise<void> {
    const csv = await this.fachada().exportarCsv(this.columnas().map(({ titulo, valor }) => ({ titulo, valor })));
    if (csv !== null) {
      descargarArchivo(this.nombreArchivo() + EXTENSION_CSV, csv, TIPO_CSV);
    }
  }

  protected ordenar(columna: ColumnaTabla<T>): void {
    if (columna.campoOrden) {
      void this.fachada().ordenarPor(columna.campoOrden);
    }
  }

  protected indicadorOrden(columna: ColumnaTabla<T>): string {
    const sentido = columna.campoOrden ? this.fachada().sentidoDe(columna.campoOrden) : null;
    if (sentido === null) {
      return '';
    }
    return sentido === 'asc' ? '▲' : '▼';
  }

  protected ariaOrden(columna: ColumnaTabla<T>): 'ascending' | 'descending' | 'none' {
    const sentido = columna.campoOrden ? this.fachada().sentidoDe(columna.campoOrden) : null;
    if (sentido === null) {
      return 'none';
    }
    return sentido === 'asc' ? 'ascending' : 'descending';
  }
}
