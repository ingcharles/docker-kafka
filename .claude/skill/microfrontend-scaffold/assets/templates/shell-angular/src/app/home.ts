import { Component, ViewEncapsulation, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShellState } from './shell-state';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly state = inject(ShellState);
}
