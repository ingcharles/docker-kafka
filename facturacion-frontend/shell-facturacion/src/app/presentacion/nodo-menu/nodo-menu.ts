import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icono } from '@facturacion-frontend/ui';
import { esPantalla, obtenerRutaPantalla } from '../../dominio/menu/menu';
import type { OpcionMenu } from '../../dominio/menu/interfaces/opcion-menu';

// Lo que contiene una carpeta del menú lateral: sus pantallas y sus subcarpetas, que se dibujan con este mismo componente
// (el menú tiene la profundidad que tenga el árbol de la base).
@Component({
  selector: 'app-nodo-menu',
  imports: [Icono, RouterLink, RouterLinkActive],
  templateUrl: './nodo-menu.html',
})
export class NodoMenu {
  readonly carpeta = input.required<OpcionMenu>();
  /** Carpeta de primer nivel: su código es el módulo de las pantallas que no traen el suyo. */
  readonly raiz = input.required<OpcionMenu>();
  readonly expandidos = input.required<ReadonlySet<string>>();
  readonly activas = input.required<ReadonlySet<string>>();
  readonly alternar = output<string>();
  readonly navegar = output<void>();

  protected readonly esPantalla = esPantalla;

  protected obtenerRuta(pantalla: OpcionMenu): string {
    return obtenerRutaPantalla(this.raiz(), pantalla);
  }
}
