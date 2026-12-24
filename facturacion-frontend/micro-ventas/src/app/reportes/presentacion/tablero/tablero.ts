import { Component, type OnInit, computed, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Avisos, Boton, CampoTexto } from '@facturacion-frontend/ui';
import { FachadaTablero } from '../../aplicacion/fachada-tablero/fachada-tablero';
import { calcularVariacion, sumarVentaNeta } from '../../dominio/tablero/tablero';
import { Grafico } from '../grafico/grafico';

/** Colores de estado (bueno, advertencia, crítico) y gris para lo anulado. */
const COLORES_ESTADO = ['#0aac23', '#fbb315', '#dc3c3d', '#9c9c9c'];

// Pantalla "Tablero de decisiones": cuánto se vendió, a quién, qué y cómo se cobró, y qué comprobantes hay que revisar.
@Component({
  selector: 'micro-reportes-tablero',
  imports: [Avisos, Grafico, Boton, CampoTexto, ReactiveFormsModule],
  templateUrl: './tablero.html',
})
export class Tablero implements OnInit {
  protected readonly fachada = inject(FachadaTablero);
  protected readonly dinero = formatearDinero;

  protected readonly filtros = new FormGroup({
    desde: new FormControl(this.fachada.inicio.desde, { nonNullable: true }),
    hasta: new FormControl(this.fachada.inicio.hasta, { nonNullable: true }),
  });
  protected readonly ventaNeta = computed(() => sumarVentaNeta(this.fachada.datos()?.ventas ?? []));
  protected readonly ventas = computed(() => (this.fachada.datos()?.ventas ?? []).map((venta) => ({ nombre: venta.periodo, valor: venta.ventaNeta })));

  protected readonly coloresEstado = COLORES_ESTADO;
  protected magnitud(cambio: number): string {
    return String(Math.abs(cambio)).replace('.', ',');
  }
  protected readonly variacion = computed(() => calcularVariacion(this.ventaNeta(), this.fachada.datos()?.ventaNetaAnterior ?? 0));
  protected readonly estados = computed(() => {
    const resumen = this.fachada.datos()?.resumen;
    const conteos = resumen ? [resumen.autorizados, resumen.pendientes, resumen.rechazados, resumen.anulados] : [];
    return conteos.some((conteo) => conteo > 0)
      ? ['Autorizados', 'Pendientes', 'Rechazados', 'Anulados'].map((nombre, indice) => ({ nombre, valor: conteos[indice] ?? 0 }))
      : [];
  });

  ngOnInit(): void {
    this.consultar();
  }

  protected consultar(): void {
    const { desde, hasta } = this.filtros.getRawValue();
    void this.fachada.consultar(desde, hasta);
  }
}
