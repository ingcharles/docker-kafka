import { Component, inject } from '@angular/core';
import { Layout } from './layout';
import { Login } from './login';
import { ShellState } from './shell-state';

@Component({
  selector: 'app-root',
  imports: [Layout, Login],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly state = inject(ShellState);
}
