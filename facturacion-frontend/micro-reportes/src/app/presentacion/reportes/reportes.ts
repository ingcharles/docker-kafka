import { Component, type OnInit, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { obtenerNombreTipoComprobante } from '@facturacion-frontend/comun';
import { Boton, CampoTexto, Selector, TablaPaginada, type ColumnaTabla, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaReportes } from '../../aplicacion/fachada-reportes/fachada-reportes';
import type { FilaReporte } from '../../aplicacion/puertos';
import { formatearCelda } from '../../dominio/reporte/formato-celda';
import { AGRUPACIONES, TIPOS_COMPROBANTE, type Agrupacion } from '../../dominio/reporte/reporte';

const ETIQUETAS_AGRUPACION: Readonly<Record<Agrupacion, string>> = { DIA: 'Por día', MES: 'Por mes' };
const TEXTO_SEDE_TODAS = 'Todos';

// Pantalla única de reportes: elegir uno, indicar sus filtros y ver la tabla (paginada y exportable por el componente común).
@Component({
  selector: 'micro-reportes-reportes',
  imports: [Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada],
  templateUrl: './reportes.html',
})
export class Reportes implements OnInit {
  protected readonly fachada = inject(FachadaReportes);

  protected readonly textoSedeTodas = TEXTO_SEDE_TODAS;
  protected readonly opcionesReporte: readonly OpcionSelector[] = this.fachada.reportes.map((reporte) => ({ valor: reporte.id, texto: reporte.etiqueta }));
  protected readonly opcionesAgrupacion: readonly OpcionSelector[] = AGRUPACIONES.map((agrupacion) => ({ valor: agrupacion, texto: ETIQUETAS_AGRUPACION[agrupacion] }));
  protected readonly opcionesTipo: readonly OpcionSelector[] = TIPOS_COMPROBANTE.map((tipo) => ({ valor: tipo, texto: obtenerNombreTipoComprobante(tipo) }));

  protected readonly reporte = new FormControl(this.fachada.definicion().id, { nonNullable: true });
  protected readonly filtros = new FormGroup({
    desde: new FormControl(this.fachada.listado.filtros().desde, { nonNullable: true }),
    hasta: new FormControl(this.fachada.listado.filtros().hasta, { nonNullable: true }),
    agrupar: new FormControl<Agrupacion>(this.fachada.listado.filtros().agrupar, { nonNullable: true }),
    tipo: new FormControl<string>(this.fachada.listado.filtros().tipo, { nonNullable: true }),
    establecimiento: new FormControl('', { nonNullable: true }),
    puntoEmision: new FormControl('', { nonNullable: true }),
  });

  protected readonly columnas = computed<readonly ColumnaTabla<FilaReporte>[]>(() =>
    this.fachada.definicion().columnas.map((columna) => ({ titulo: columna.titulo, valor: (fila) => formatearCelda(fila[columna.campo], columna.formato) })),
  );

  constructor() {
    this.reporte.valueChanges.pipe(takeUntilDestroyed()).subscribe((id) => this.fachada.elegir(id));
  }

  ngOnInit(): void {
    this.fachada.mostrarMigas(null);
  }

  protected consultar(): void {
    void this.fachada.consultar(this.filtros.getRawValue());
  }
}
