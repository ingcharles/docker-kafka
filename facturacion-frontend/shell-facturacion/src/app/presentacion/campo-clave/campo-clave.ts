import { Component, computed, input, model, signal } from '@angular/core';
import { evaluarFortaleza } from '@facturacion-frontend/comun';

// Contraseña con botón para verla y, si se pide, su nivel de fortaleza. La regla vive en `comun`.
@Component({
  selector: 'app-campo-clave',
  templateUrl: './campo-clave.html',
})
export class CampoClave {
  readonly identificador = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly autocompletar = input<'current-password' | 'new-password'>('new-password');
  readonly mostrarFortaleza = input(false);
  readonly valor = model('');

  protected readonly visible = signal(false);
  protected readonly fortaleza = computed(() => evaluarFortaleza(this.valor()));
}
