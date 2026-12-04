import { Component, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { getManifest, loadMfe } from './mfe-loader';
import { ShellState } from './shell-state';

// Abre el micro de la URL (/:mfe/<pantalla>) si el usuario tiene permiso. La pantalla llega al micro en el atributo "path".
@Component({
  selector: 'app-mfe-host',
  templateUrl: './mfe-host.html',
  styleUrl: './mfe-host.css',
})
export class MfeHost {
  readonly mfe = input.required<string>();
  readonly sub = input<string>('');
  private readonly state = inject(ShellState);
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  protected readonly loading = signal(true);
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly allowed = computed(() => {
    const groups = this.state.groups();
    return groups === null ? undefined : groups.some((g) => g.name === this.mfe());
  });

  constructor() {
    effect((onCleanup) => {
      const name = this.mfe();
      const host = this.box().nativeElement;
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
        host.replaceChildren();
      });
      if (this.allowed() !== true) return;
      this.error.set(undefined);
      this.loading.set(true);
      getManifest()
        .then(async (manifest) => {
          const entry = manifest[name];
          if (!entry) throw new Error(`El micro «${name}» no existe en mfes.json`);
          await loadMfe(entry);
          if (cancelled) return;
          const el = document.createElement(entry.tag);
          el.setAttribute('path', untracked(() => this.sub()));
          host.replaceChildren(el);
          this.loading.set(false);
        })
        .catch((e: Error) => {
          if (cancelled) return;
          this.error.set(e.message);
          this.loading.set(false);
        });
    });

    // Cambiar de pantalla dentro del mismo micro no lo vuelve a montar
    effect(() => {
      const sub = this.sub();
      this.box().nativeElement.firstElementChild?.setAttribute('path', sub);
    });
  }
}
