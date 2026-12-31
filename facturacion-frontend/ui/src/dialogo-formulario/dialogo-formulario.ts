import { Component, ElementRef, computed, effect, input, output, viewChild } from '@angular/core';
import { Arrastrable } from '../arrastrable/arrastrable';
import { Boton } from '../boton/boton';
import { PREFIJO_DIALOGO, armarIdentificador, generarSufijo } from '../identificador/identificador';

/**
 * Ventana modal para llenar un registro (agregar o editar) sin dejar la pantalla: la pantalla muestra solo la tabla y un
 * botón «Agregar»; al pulsarlo se abre este diálogo con los campos, y al guardar se cierra y la fila aparece en la tabla.
 * Usa el `<dialog>` nativo (bloquea el fondo, cierra con Escape y devuelve el foco). El contenido —normalmente un
 * `<form>` con sus acciones— se proyecta dentro; quien lo usa decide cuándo `abierto` y recibe `cerrado` al cancelar.
 * Se puede mover arrastrando su encabezado, salvo con `[arrastrable]="false"`.
 */
@Component({
  selector: 'ui-dialogo-formulario',
  imports: [Arrastrable, Boton],
  templateUrl: './dialogo-formulario.html',
})
export class DialogoFormulario {
  readonly abierto = input.required<boolean>();
  readonly titulo = input.required<string>();
  /** Parte propia del `id` del `<dialog>`: el componente le antepone `dlg-`; si no se indica se genera uno único. */
  readonly identificador = input<string>();
  /** Con `false` la ventana queda fija en el centro. */
  readonly arrastrable = input(true);
  readonly cerrado = output<void>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly generado = generarSufijo(PREFIJO_DIALOGO);
  protected readonly id = computed(() => armarIdentificador(PREFIJO_DIALOGO, this.identificador(), this.generado));

  constructor() {
    effect(() => {
      const elemento = this.dialogo().nativeElement;
      if (this.abierto() && !elemento.open) {
        elemento.showModal();
      } else if (!this.abierto() && elemento.open) {
        elemento.close();
      }
    });
  }

  protected cancelarConEscape(evento: Event): void {
    evento.preventDefault();
    this.cerrado.emit();
  }
}
