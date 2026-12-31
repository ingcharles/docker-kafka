import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { Boton } from '../boton/boton';
import { descargarArchivo } from '../descarga/descarga';
import { imprimirPdf } from '../descarga/imprimir';
import { DialogoFormulario } from '../dialogo-formulario/dialogo-formulario';
import { dibujarPaginas } from './dibujar-paginas';
import { Alerta } from '../alerta/alerta';

const ZOOM_INICIAL = 1;
const ZOOM_MINIMO = 0.5;
const ZOOM_MAXIMO = 3;
const PASO_ZOOM = 0.25;
const NOMBRE_POR_DEFECTO = 'documento.pdf';
const TIPO_PDF = 'application/pdf';

/**
 * Visor de PDF común (PDF.js, la librería de Mozilla): muestra en un diálogo el PDF que se le entrega, página por página,
 * con acercar, alejar, imprimir y descargar, sin depender del visor del navegador. Sirve para el RIDE de un comprobante y para
 * cualquier otro PDF: quien lo usa le pasa `contenido` (el `Blob` que devolvió la API) y decide cuándo `abierto`.
 */
@Component({
  selector: 'ui-visor-pdf',
  imports: [Alerta, Boton, DialogoFormulario],
  templateUrl: './visor-pdf.html',
})
export class VisorPdf {
  readonly abierto = input.required<boolean>();
  readonly titulo = input.required<string>();
  readonly contenido = input<Blob | null>(null);
  /** Nombre con el que se guarda al descargar. */
  readonly nombreArchivo = input<string>();
  /** Parte propia del `id` del diálogo (`dlg-`). */
  readonly identificador = input<string>();
  /** Se puede mover arrastrando su encabezado. */
  readonly arrastrable = input(true);
  readonly cerrado = output<void>();

  protected readonly zoom = signal(ZOOM_INICIAL);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly paginas = signal(0);
  private readonly lienzo = viewChild<ElementRef<HTMLElement>>('lienzo');
  private secuencia = 0;

  constructor() {
    effect(() => {
      const contenido = this.contenido();
      const zoom = this.zoom();
      const lienzo = this.lienzo()?.nativeElement;
      if (this.abierto() && contenido && lienzo) {
        void this.dibujar(contenido, zoom, lienzo);
      }
    });
    effect(() => {
      if (!this.abierto()) {
        this.zoom.set(ZOOM_INICIAL);
      }
    });
  }

  protected acercar(): void {
    this.zoom.update((valor) => Math.min(ZOOM_MAXIMO, valor + PASO_ZOOM));
  }

  protected alejar(): void {
    this.zoom.update((valor) => Math.max(ZOOM_MINIMO, valor - PASO_ZOOM));
  }

  protected restablecer(): void {
    this.zoom.set(ZOOM_INICIAL);
  }

  protected imprimir(): void {
    const contenido = this.contenido();
    if (contenido) {
      imprimirPdf(contenido);
    }
  }

  protected descargar(): void {
    const contenido = this.contenido();
    if (contenido) {
      descargarArchivo(this.nombreArchivo() ?? NOMBRE_POR_DEFECTO, contenido, TIPO_PDF);
    }
  }

  protected describirZoom(): string {
    return `${Math.round(this.zoom() * 100)} %`;
  }

  private async dibujar(contenido: Blob, zoom: number, lienzo: HTMLElement): Promise<void> {
    const actual = ++this.secuencia;
    this.cargando.set(true);
    this.error.set(undefined);
    try {
      const total = await dibujarPaginas(contenido, zoom, lienzo, () => actual !== this.secuencia);
      if (actual === this.secuencia) {
        this.paginas.set(total);
      }
    } catch (error) {
      if (actual === this.secuencia) {
        this.error.set(obtenerMensajeDeError(error));
      }
    } finally {
      if (actual === this.secuencia) {
        this.cargando.set(false);
      }
    }
  }
}
