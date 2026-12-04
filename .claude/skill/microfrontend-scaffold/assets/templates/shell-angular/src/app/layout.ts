import { Component, ViewEncapsulation, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { startBridge } from './bridge';
import { Breadcrumbs } from './breadcrumbs';
import { getConfig, getToken, watchExpiry, type Session } from './session';
import { ShellState } from './shell-state';
import { currentTheme, toggleTheme, type Theme } from './theme';

@Component({
  selector: 'app-layout',
  imports: [Breadcrumbs, RouterLink, RouterLinkActive, RouterOutlet],
  host: { '(document:keydown.escape)': 'open.set(false)' }, // Escape cierra el menú en móvil
  encapsulation: ViewEncapsulation.None,
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  protected readonly state = inject(ShellState);
  private readonly router = inject(Router);
  protected readonly session = this.state.session() as Session;
  protected readonly open = signal(false); // menú deslizable en móvil
  protected readonly expanded = signal<ReadonlySet<string>>(new Set());
  protected readonly theme = signal<Theme>(currentTheme());
  protected readonly toggle = toggleTheme;
  protected readonly current = signal(this.mfeOf(this.router.url));

  constructor() {
    if (this.current()) this.expand(this.current());

    // El módulo abierto se despliega solo
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      const c = this.mfeOf(this.router.url);
      this.current.set(c);
      if (c) this.expand(c);
    });

    // Puente con los micros (token, navegación, 401) y cierre de sesión al vencer el token
    const stopBridge = startBridge({
      getToken,
      navigate: (mfe, path) => void this.router.navigateByUrl(`/${mfe}${path ? `/${path}` : ''}`),
      unauthorized: () => this.state.signOut(),
    });
    const stopExpiry = watchExpiry(() => this.state.signOut());
    inject(DestroyRef).onDestroy(() => {
      stopBridge();
      stopExpiry();
    });

    // Menú = módulos permitidos + submenú de cada micro.  landing "first": abre la primera pantalla permitida.
    this.state.loadGroups(this.session).then(async (groups) => {
      const first = groups[0];
      if (this.router.url === '/' && first && (await getConfig()).landing === 'first')
        void this.router.navigateByUrl(`/${first.name}${first.items[0] ? `/${first.items[0].path}` : ''}`, { replaceUrl: true });
    });
  }

  protected isOpen(name: string): boolean {
    return this.expanded().has(name);
  }

  protected toggleGroup(name: string): void {
    this.expanded.update((s) => {
      const next = new Set(s);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  }

  private expand(name: string): void {
    this.expanded.update((s) => (s.has(name) ? s : new Set(s).add(name)));
  }

  private mfeOf(url: string): string {
    return url.split(/[?#]/)[0].split('/')[1] ?? '';
  }
}
