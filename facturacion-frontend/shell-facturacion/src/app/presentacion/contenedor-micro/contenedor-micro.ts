import { Component, type ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { cargarMicro, obtenerManifiesto } from '../../infraestructura/cargador-micros/cargador-micros';

// Abre el micro de la URL (/:micro/<pantalla>) si el usuario tiene permiso. La pantalla llega al micro en el atributo "path".
@Component({
  selector: 'app-contenedor-micro',
  templateUrl: './contenedor-micro.html',
})
export class ContenedorMicro {
  readonly micro = input.required<string>();
  readonly pantalla = input<string>('');
  private readonly estado = inject(EstadoShell);
  private readonly caja = viewChild.required<ElementRef<HTMLElement>>('caja');
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | undefined>(undefined);
  /** undefined mientras carga el menú. */
  protected readonly permitido = computed(() => {
    const grupos = this.estado.grupos();
    return grupos === null ? undefined : grupos.some((g) => g.nombre === this.micro());
  });

  constructor() {
    effect((alLimpiar) => {
      const nombre = this.micro();
      // Al cambiar la empresa activa se vuelve a montar el micro: lo que muestra y el token que usa son de esa empresa.
      this.estado.rucActivo();
      const anfitrion = this.caja().nativeElement;
      let cancelado = false;
      alLimpiar(() => {
        cancelado = true;
        anfitrion.replaceChildren();
      });
      if (this.permitido() !== true) {
        return;
      }
      this.error.set(undefined);
      this.cargando.set(true);
      obtenerManifiesto()
        .then(async (manifiesto) => {
          const entrada = manifiesto[nombre];
          if (!entrada) {
            throw new Error(`El micro «${nombre}» no existe en mfes.json`);
          }
          await cargarMicro(nombre, entrada);
          if (cancelado) {
            return;
          }
          const elemento = document.createElement(entrada.tag);
          elemento.setAttribute('path', untracked(() => this.pantalla()));
          anfitrion.replaceChildren(elemento);
          this.cargando.set(false);
        })
        .catch((error: unknown) => {
          if (cancelado) {
            return;
          }
          this.error.set(error instanceof Error ? error.message : String(error));
          this.cargando.set(false);
        });
    });

    // Cambiar de pantalla dentro del mismo micro no lo vuelve a montar.
    effect(() => {
      const pantalla = this.pantalla();
      this.caja().nativeElement.firstElementChild?.setAttribute('path', pantalla);
    });
  }
}
