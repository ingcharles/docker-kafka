import { Component, DestroyRef, type ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { formatearDinero } from '@facturacion-frontend/comun';
import { ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip } from 'chart.js';
import type { Posicion } from '../../dominio/tablero/interfaces/posicion';
import { armarConfiguracion, PALETA } from './configuracion-grafico';
import type { TipoGrafico } from './tipos/tipo-grafico';

Chart.register(ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip);

// Un gráfico del tablero. El dibujo va en un canvas; la lista oculta da los mismos datos a los lectores de pantalla.
@Component({
  selector: 'micro-reportes-grafico',
  templateUrl: './grafico.html',
})
export class Grafico {
  readonly titulo = input.required<string>();
  readonly tipo = input.required<TipoGrafico>();
  readonly posiciones = input.required<readonly Posicion[]>();
  readonly colores = input<readonly string[]>(PALETA);
  readonly esDinero = input(true);

  private readonly lienzo = viewChild<ElementRef<HTMLCanvasElement>>('lienzo');
  private grafico: Chart | undefined;

  constructor() {
    effect(() => this.dibujar());
    inject(DestroyRef).onDestroy(() => this.grafico?.destroy());
  }

  protected formatear(valor: number): string {
    return this.esDinero() ? formatearDinero(valor) : String(valor);
  }

  private dibujar(): void {
    const lienzo = this.lienzo()?.nativeElement;
    const posiciones = this.posiciones();
    this.grafico?.destroy();
    this.grafico = undefined;
    // Sin canvas (no hay datos, o el entorno de pruebas no lo implementa) no hay nada que dibujar.
    if (lienzo === undefined || typeof ResizeObserver === 'undefined' || posiciones.length === 0) {
      return;
    }
    const estilo = getComputedStyle(lienzo);
    const leer = (variable: string, respaldo: string): string => estilo.getPropertyValue(variable).trim() || respaldo;
    const colores = { serie: leer('--brand', PALETA[0] as string), texto: leer('--text', '#444444'), rejilla: leer('--border', '#dddddd') };
    this.grafico = new Chart(lienzo, armarConfiguracion(this.tipo(), posiciones, colores, this.colores(), this.esDinero()));
  }
}
