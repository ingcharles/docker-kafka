import { Injectable, signal } from '@angular/core';
import { loadMenu, type MenuGroup } from './menu';
import { getManifest } from './mfe-loader';
import { login, logout, restoreSession, type Session } from './session';

// Estado compartido del shell: sesión y módulos permitidos para el usuario.
@Injectable({ providedIn: 'root' })
export class ShellState {
  /** undefined = comprobando sesión · null = sin sesión (login) · Session = dentro */
  readonly session = signal<Session | null | undefined>(undefined);
  readonly groups = signal<MenuGroup[] | null>(null);
  readonly menuError = signal<string | undefined>(undefined);

  constructor() {
    restoreSession().then((s) => this.session.set(s));
  }

  async signIn(username: string, password: string): Promise<void> {
    this.session.set(await login(username, password));
  }

  signOut(): void {
    logout();
    this.groups.set(null);
    this.menuError.set(undefined);
    this.session.set(null);
  }

  /** Menú = módulos permitidos + submenú de cada micro. */
  async loadGroups(session: Session): Promise<MenuGroup[]> {
    try {
      const groups = await loadMenu(await getManifest(), session.permissions);
      this.groups.set(groups);
      return groups;
    } catch (e) {
      this.menuError.set((e as Error).message);
      return [];
    }
  }
}
