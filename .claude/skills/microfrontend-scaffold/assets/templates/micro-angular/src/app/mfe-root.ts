import { Component, DestroyRef, ViewEncapsulation, inject, input, signal } from '@angular/core';
import { navigate, onBreadcrumbRoot, setBreadcrumb, userName } from './shell';

@Component({
  selector: 'mfe-__NAME__-root',
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './mfe-root.html',
  styleUrl: './mfe-root.css',
})
export class MfeRoot {
  /** Pantalla actual (atributo "path" del elemento; cambia sin recargar el micro). */
  readonly path = input('');
  protected readonly count = signal(0);
  protected readonly detail = signal<number | null>(null);
  protected readonly user = signal<string | null>(null);

  constructor() {
    userName().then((n) => this.user.set(n));
    inject(DestroyRef).onDestroy(onBreadcrumbRoot(() => this.back())); // el usuario pulsó la miga del micro
  }

  protected open(): void {
    this.detail.set(this.count());
    setBreadcrumb([{ label: `Detalle #${this.count()}` }]); // añade un nivel a las migas de pan del shell
  }

  protected go(): void {
    navigate('nuevo');
  }

  protected back(): void {
    this.detail.set(null);
    setBreadcrumb([]);
  }
}
