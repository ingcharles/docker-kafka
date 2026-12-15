import { Component, computed, effect, input, signal } from '@angular/core';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';
import { evaluarFortaleza } from '@facturacion-frontend/comun';
import { Boton } from '../boton/boton';
import { crearEstadoDeControl } from '../validacion/estado-validacion';
import { PREFIJO_CAMPO_CONTRASENA, generarSufijo } from '../identificador/identificador';
import { normalizarColumnas } from '../rejilla/columnas';

/**
 * Campo de contraseña común: mostrar u ocultar lo escrito y, si `mostrarFortaleza`, el nivel (baja, media o alta)
 * con la lista de lo que se recomienda y qué caracteres especiales sirven. La regla vive en `comun`
 * (`evaluarFortaleza`); aquí solo se dibuja. La API exige solo la longitud: el nivel orienta, no bloquea.
 */
@Component({
  selector: 'ui-campo-contrasena',
  imports: [Boton, ReactiveFormsModule],
  templateUrl: './campo-contrasena.html',
})
export class CampoContrasena {
  readonly control = input.required<FormControl<string>>();
  readonly etiqueta = input.required<string>();
  readonly autocompletar = input<'current-password' | 'new-password'>('current-password');
  /** Columnas (1 a 12) que ocupa en un formulario en rejilla; sin valor usa el ancho por defecto del formulario. */
  readonly columnas = input<number | undefined, number | string | null | undefined>(undefined, { transform: normalizarColumnas });
  readonly mostrarFortaleza = input(false);

  /** Parte propia del `id` (`pwd-…`) del campo y de sus elementos; si no se indica se genera uno único. */
  readonly identificador = input<string>();
  protected readonly validacion = crearEstadoDeControl(this.control);
  private readonly generado = generarSufijo(PREFIJO_CAMPO_CONTRASENA);
  protected readonly base = computed(() => this.identificador() ?? this.generado);
  protected readonly visible = signal(false);
  private readonly texto = signal('');
  protected readonly fortaleza = computed(() => evaluarFortaleza(this.texto()));

  constructor() {
    // Sigue el valor del control, también cuando se cambia por código (reset al enviar el formulario).
    effect((alLimpiar) => {
      const control = this.control();
      this.texto.set(control.value);
      const suscripcion = control.valueChanges.subscribe((valor) => this.texto.set(valor));
      alLimpiar(() => suscripcion.unsubscribe());
    });
  }

  protected alternarVisibilidad(): void {
    this.visible.update((valor) => !valor);
  }
}
