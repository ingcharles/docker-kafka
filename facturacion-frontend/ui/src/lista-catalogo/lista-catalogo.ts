import { computed, signal } from '@angular/core';
import { buscarPredeterminado, obtenerMensajeDeError, obtenerTextoCatalogo, type ElementoCatalogo } from '@facturacion-frontend/comun';
import type { OpcionSelector } from '../selector/interfaces/opcion-selector';
import type { CargarCatalogo } from './tipos/cargar-catalogo';

/**
 * Estado común de un catálogo que viene de la base (tipos de comprobante, de identificación, roles...): se carga una vez y
 * alimenta los combos y los nombres de las tablas. Cada pantalla le entrega solo la función que llama a su API.
 */
export class ListaCatalogo {
  readonly elementos = signal<readonly ElementoCatalogo[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | undefined>(undefined);

  /** Las opciones de un combo: el valor que viaja al servicio y el nombre que ve la persona. */
  readonly opciones = computed<readonly OpcionSelector[]>(() => this.elementos().map((elemento) => ({ valor: elemento.valor, texto: elemento.texto })));

  /** El valor que un formulario nuevo trae elegido; sin marca en el catálogo, cada pantalla decide. */
  readonly predeterminado = computed<string | undefined>(() => buscarPredeterminado(this.elementos())?.valor);

  constructor(private readonly cargarCatalogo: CargarCatalogo) {}

  /** Carga el catálogo si aún no está; con `forzar` lo vuelve a pedir. */
  async cargar(forzar = false): Promise<void> {
    if (this.cargando() || (!forzar && this.elementos().length > 0)) {
      return;
    }
    this.cargando.set(true);
    this.error.set(undefined);
    try {
      this.elementos.set(await this.cargarCatalogo());
    } catch (error) {
      this.error.set(obtenerMensajeDeError(error));
    } finally {
      this.cargando.set(false);
    }
  }

  /** El nombre de un valor; si el catálogo no lo trae se muestra el valor tal cual. */
  obtenerTexto(valor: string): string {
    return obtenerTextoCatalogo(this.elementos(), valor);
  }
}
