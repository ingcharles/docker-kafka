import { Component, ViewEncapsulation, inject, signal } from '@angular/core';
import { getConfig } from './session';
import { ShellState } from './shell-state';

@Component({
  selector: 'app-login',
  encapsulation: ViewEncapsulation.None,
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly state = inject(ShellState);
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly busy = signal(false);
  protected readonly hint = signal<string | undefined>(undefined);

  constructor() {
    getConfig().then((c) => this.hint.set(c.loginHint)).catch(() => undefined);
  }

  protected async submit(event: Event, username: string, password: string): Promise<void> {
    event.preventDefault();
    this.busy.set(true);
    this.error.set(undefined);
    try {
      await this.state.signIn(username.trim(), password);
    } catch (e) {
      this.error.set((e as Error).message);
      this.busy.set(false);
    }
  }
}
