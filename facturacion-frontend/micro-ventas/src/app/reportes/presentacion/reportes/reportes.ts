import { Component, type OnInit, computed, effect, inject, input } from '@angular/core';
import { formatearDinero } from '@facturacion-frontend/comun';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Avisos, Boton, CampoTexto, Selector, TablaPaginada, type ColumnaTabla, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaReportes } from '../../aplicacion/fachada-reportes/fachada-reportes';
import type { FilaReporte } from '../../aplicacion/tipos/fila-reporte';
import { formatearCelda } from '../../dominio/reporte/formato-celda';
import { esColumnaNumerica } from '../../dominio/reporte/reporte';
import { sumaColumna, sumarColumna } from '../../dominio/reporte/totales';
import { TEXTO_TODOS, describirEstablecimiento, describirPuntoEmision } from '../../dominio/sede/sede';
import type { Agrupacion } from '../../dominio/reporte/tipos/agrupacion';

// Pantalla de un reporte (el que indica el menú): indicar sus filtros y ver la tabla (paginada y exportable por el componente común).
@Component({
  selector: 'micro-reportes-reportes',
  imports: [Avisos, Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada],
  templateUrl: './reportes.html',
})
export class Reportes implements OnInit {
  protected readonly fachada = inject(FachadaReportes);
  /** Id del reporte que se abre; cambia cuando la persona elige otro reporte del menú. */
  readonly reporte = input.required<string>();

  protected readonly textoTodos = TEXTO_TODOS;
  protected readonly dinero = formatearDinero;
  protected readonly opcionesAgrupacion = computed<readonly OpcionSelector[]>(() => this.fachada.agrupaciones.opciones());
  protected readonly opcionesTipo = this.fachada.tiposComprobante.opciones;
  protected readonly opcionesEstablecimiento = computed<readonly OpcionSelector[]>(() =>
    this.fachada.establecimientos().map((establecimiento) => ({ valor: establecimiento.codigo, texto: describirEstablecimiento(establecimiento) })),
  );
  protected readonly opcionesPunto = computed<readonly OpcionSelector[]>(() =>
    this.fachada.puntos().map((punto) => ({ valor: punto.codigo, texto: describirPuntoEmision(punto) })),
  );

  protected readonly filtros = new FormGroup({
    desde: new FormControl(this.fachada.listado.filtros().desde, { nonNullable: true }),
    hasta: new FormControl(this.fachada.listado.filtros().hasta, { nonNullable: true }),
    agrupar: new FormControl<Agrupacion>(this.fachada.listado.filtros().agrupar, { nonNullable: true }),
    tipo: new FormControl<string>(this.fachada.listado.filtros().tipo, { nonNullable: true }),
    establecimiento: new FormControl('', { nonNullable: true }),
    puntoEmision: new FormControl('', { nonNullable: true }),
  });

  protected readonly columnas = computed<readonly ColumnaTabla<FilaReporte>[]>(() =>
    this.fachada.definicion().columnas.map((columna) => ({
      titulo: columna.titulo,
      numerica: esColumnaNumerica(columna),
      valor: (fila) => formatearCelda(fila[columna.campo], columna.formato),
      ...(sumaColumna(columna) ? { total: (filas: readonly FilaReporte[]) => sumarColumna(filas, columna) } : {}),
    })),
  );

  constructor() {
    effect(() => this.fachada.elegir(this.reporte()));
    // El tipo y la agrupación predeterminados llegan con sus catálogos; lo que la persona ya eligió no se toca.
    effect(() => {
      const tipo = this.fachada.tiposComprobante.predeterminado();
      if (tipo !== undefined && this.filtros.controls.tipo.pristine) {
        this.filtros.controls.tipo.setValue(tipo);
      }
    });
    effect(() => {
      const agrupar = this.fachada.agrupaciones.predeterminado() as Agrupacion | undefined;
      if (agrupar !== undefined && this.filtros.controls.agrupar.pristine) {
        this.filtros.controls.agrupar.setValue(agrupar);
      }
    });
    // Al cambiar de establecimiento se cargan sus puntos y se limpia el punto elegido antes.
    this.filtros.controls.establecimiento.valueChanges.pipe(takeUntilDestroyed()).subscribe((codigo) => {
      this.filtros.controls.puntoEmision.setValue('');
      void this.fachada.elegirEstablecimiento(codigo);
    });
  }

  ngOnInit(): void {
    void this.fachada.tiposComprobante.cargar();
    void this.fachada.cargarSedes();
    this.fachada.mostrarMigas(null);
  }

  protected consultar(): void {
    void this.fachada.consultar(this.filtros.getRawValue());
  }
}
