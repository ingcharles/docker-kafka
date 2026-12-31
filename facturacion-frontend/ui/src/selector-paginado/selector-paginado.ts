import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { PREFIJO_SELECTOR, armarIdentificador, generarSufijo } from '../identificador/identificador';
import { normalizarColumnas } from '../rejilla/columnas';
import { crearEstadoValidacion } from '../validacion/estado-validacion';
import type { OpcionSelector } from '../selector/interfaces/opcion-selector';

/** A esta distancia del final de la lista (en píxeles) ya se pide la página siguiente. */
const MARGEN_AL_FINAL = 48;
const TEXTO_SIN_ELEGIR = 'Seleccione...';
const TECLAS_DE_APERTURA: readonly string[] = ['ArrowDown', 'ArrowUp'];
const TECLAS_DE_ELECCION: readonly string[] = ['Enter', ' '];

/**
 * Lista desplegable para muchas opciones que llegan por páginas: al bajar hasta el final (o con el botón «Cargar más»)
 * emite `pedirMas` y la pantalla agrega las siguientes a `opciones`. No pide datos por su cuenta. Se usa como cualquier
 * control (`formControlName` o `[formControl]`) y se maneja con el teclado (patrón «combobox» de WAI-ARIA).
 */
@Component({
  selector: 'ui-selector-paginado',
  host: { '(document:click)': 'alPulsarEnElDocumento($event)', '(focusout)': 'alPerderElFoco($event)' },
  templateUrl: './selector-paginado.html',
})
export class SelectorPaginado implements ControlValueAccessor {
  readonly etiqueta = input.required<string>();
  /** Columnas (1 a 12) que ocupa en un formulario en rejilla. */
  readonly columnas = input<number | undefined, number | string | null | undefined>(undefined, { transform: normalizarColumnas });
  /** Las opciones cargadas hasta ahora. */
  readonly opciones = input.required<readonly OpcionSelector[]>();
  readonly identificador = input<string>();
  readonly marcador = input<string>();
  readonly hayMas = input(false);
  readonly cargando = input(false);
  /** Por qué falló la última página; mientras esté, solo se reintenta con el botón. */
  readonly error = input<string>();
  readonly pedirMas = output<void>();

  protected readonly valor = signal('');
  protected readonly abierto = signal(false);
  /** Posición de la opción señalada con el teclado. */
  protected readonly activa = signal(0);
  protected readonly deshabilitado = signal(false);
  protected readonly validacion = crearEstadoValidacion(this);
  private readonly elemento: HTMLElement = inject(ElementRef).nativeElement;
  private readonly generado = generarSufijo(PREFIJO_SELECTOR);
  protected readonly id = computed(() => armarIdentificador(PREFIJO_SELECTOR, this.identificador(), this.generado));
  /** Si la opción elegida aún no se ha cargado se muestra su valor, para que nunca quede en blanco. */
  protected readonly textoElegido = computed(
    () => this.opciones().find((opcion) => opcion.valor === this.valor())?.texto ?? (this.valor() || (this.marcador() ?? TEXTO_SIN_ELEGIR)),
  );

  private alCambiar: (valor: string) => void = () => undefined;
  private alTocar: () => void = () => undefined;

  writeValue(valor: string | null): void {
    this.valor.set(valor ?? '');
  }

  registerOnChange(funcion: (valor: string) => void): void {
    this.alCambiar = funcion;
  }

  registerOnTouched(funcion: () => void): void {
    this.alTocar = funcion;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitado.set(deshabilitado);
  }

  protected alternar(): void {
    if (this.abierto()) {
      this.cerrar();
    } else {
      this.abrir();
    }
  }

  protected elegir(opcion: OpcionSelector | undefined): void {
    this.cerrar();
    if (opcion && opcion.valor !== this.valor()) {
      this.valor.set(opcion.valor);
      this.alCambiar(opcion.valor);
    }
  }

  protected alPulsarTecla(evento: KeyboardEvent): void {
    if (!this.abierto()) {
      if (TECLAS_DE_APERTURA.includes(evento.key)) {
        evento.preventDefault();
        this.abrir();
      }
      return;
    }
    if (TECLAS_DE_ELECCION.includes(evento.key)) {
      evento.preventDefault();
      this.elegir(this.opciones()[this.activa()]);
      return;
    }
    const destino = this.calcularDestino(evento.key);
    if (destino !== undefined) {
      evento.preventDefault();
      this.senalar(destino);
    }
  }

  protected alPulsarEscape(evento: Event): void {
    if (this.abierto()) {
      evento.stopPropagation();
      this.cerrar();
    }
  }

  protected alDesplazar(evento: Event): void {
    const lista = evento.target as HTMLElement;
    if (lista.scrollHeight - lista.scrollTop - lista.clientHeight <= MARGEN_AL_FINAL && !this.error()) {
      this.solicitarMas();
    }
  }

  protected solicitarMas(): void {
    if (this.hayMas() && !this.cargando()) {
      this.pedirMas.emit();
    }
  }

  protected alPulsarEnElDocumento(evento: Event): void {
    // composedPath y no target: en los micros (Shadow DOM) el target que llega al documento es el micro entero.
    if (this.abierto() && !evento.composedPath().includes(this.elemento)) {
      this.cerrar();
    }
  }

  protected alPerderElFoco(evento: FocusEvent): void {
    if (evento.relatedTarget && !this.elemento.contains(evento.relatedTarget as Node)) {
      this.cerrar();
    }
  }

  private abrir(): void {
    this.activa.set(Math.max(0, this.opciones().findIndex((opcion) => opcion.valor === this.valor())));
    this.abierto.set(true);
  }

  private cerrar(): void {
    if (this.abierto()) {
      this.abierto.set(false);
      this.alTocar();
    }
  }

  private calcularDestino(tecla: string): number | undefined {
    const ultima = this.opciones().length - 1;
    switch (tecla) {
      case 'ArrowDown':
        return Math.min(this.activa() + 1, ultima);
      case 'ArrowUp':
        return Math.max(this.activa() - 1, 0);
      case 'Home':
        return 0;
      case 'End':
        return ultima;
      default:
        return undefined;
    }
  }

  /** Al llegar a la última cargada se pide la página siguiente, igual que al desplazarse con el ratón. */
  private senalar(posicion: number): void {
    this.activa.set(posicion);
    if (posicion === this.opciones().length - 1) {
      this.solicitarMas();
    }
    this.elemento.querySelector(`#${this.id()}-opcion-${posicion}`)?.scrollIntoView?.({ block: 'nearest' });
  }
}
