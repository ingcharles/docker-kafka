import { Component, ViewEncapsulation, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { onCrumbs, requestRoot, type Crumb } from './crumbs';
import { ShellState } from './shell-state';

interface Item { label: string; route?: string; href?: string; root?: boolean }
const NONE = { mfe: '', items: [] as Crumb[] };

// Inicio › Módulo › Pantalla (del menú) › niveles extra que añada el micro
@Component({
  selector: 'app-breadcrumbs',
  imports: [RouterLink],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './breadcrumbs.html',
  styleUrl: './breadcrumbs.css',
})
export class Breadcrumbs {
  private readonly router = inject(Router);
  private readonly state = inject(ShellState);
  private readonly path = signal(this.pathOf(this.router.url));
  private readonly extra = signal(NONE);
  private readonly parts = computed(() => this.path().split('/').filter(Boolean));
  private readonly mfe = computed(() => this.parts()[0] ?? '');

  protected readonly items = computed<Item[]>(() => {
    const g = this.state.groups()?.find((x) => x.name === this.mfe());
    if (!g) return [];
    const sub = this.parts().slice(1).join('/');
    const screen = g.items.find((i) => i.path === sub);
    const levels: Item[] = [{ label: 'Inicio', route: '/' }, { label: g.label, route: `/${g.name}` }];
    if (screen) levels.push({ label: screen.label, route: `/${g.name}/${screen.path}` });
    levels[levels.length - 1].root = true; // último nivel que conoce el shell
    const extra = this.extra();
    const extras = extra.mfe === this.mfe() ? extra.items : [];
    return [...levels, ...extras.map((c) => ({ label: c.label, href: c.href }))];
  });

  constructor() {
    // Al cambiar de pantalla se reinician (síncrono, antes de que el micro cargue).
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      const next = this.pathOf(this.router.url);
      if (next !== this.path()) {
        this.path.set(next);
        this.extra.set(NONE);
      }
    });
    const off = onCrumbs((mfe, items) => this.extra.set({ mfe, items }));
    inject(DestroyRef).onDestroy(off);
  }

  protected goRoot(): void {
    requestRoot(this.mfe());
    this.extra.set(NONE);
  }

  private pathOf(url: string): string {
    return url.split(/[?#]/)[0];
  }
}
