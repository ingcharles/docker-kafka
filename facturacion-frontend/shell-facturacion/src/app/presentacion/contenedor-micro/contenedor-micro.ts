import { Component, type ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { tieneModulo } from '../../dominio/menu/menu';
import { buscarMicroDelModulo, cargarMicro, obtenerManifiesto } from '../../infraestructura/cargador-micros/cargador-micros';
import { Alerta } from '@facturacion-frontend/ui';

// Abre la pantalla de la URL (/:modulo/<pantalla>) si el usuario tiene permiso: busca en mfes.json el micro que atiende al módulo
// y le pasa el módulo y la pantalla en los atributos "modulo" y "path".
@Component({
  selector: 'app-contenedor-micro',
  imports: [Alerta],
  templateUrl: './contenedor-micro.html',
})
export class ContenedorMicro {
  readonly modulo = input.required<string>();
  readonly pantalla = input<string>('');
  private readonly estado = inject(EstadoShell);
  private readonly caja = viewChild.required<ElementRef<HTMLElement>>('caja');
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | undefined>(undefined);
  /** undefined mientras carga el menú. */
  protected readonly permitido = computed(() => {
    const menu = this.estado.menu();
    return menu === null ? undefined : menu.some((opcion) => tieneModulo(opcion, this.modulo()));
  });

  constructor() {
    effect((alLimpiar) => {
      const modulo = this.modulo();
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
          const nombre = buscarMicroDelModulo(manifiesto, modulo);
          const entrada = nombre === undefined ? undefined : manifiesto[nombre];
          if (nombre === undefined || !entrada) {
            throw new Error(`Ningún micro de mfes.json atiende al módulo «${modulo}»`);
          }
          await cargarMicro(nombre, entrada);
          if (cancelado) {
            return;
          }
          const elemento = document.createElement(entrada.tag);
          elemento.setAttribute('modulo', modulo);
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
