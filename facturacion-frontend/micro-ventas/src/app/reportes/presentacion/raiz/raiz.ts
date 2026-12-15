import { Component, ViewEncapsulation, input } from '@angular/core';
import { FachadaReportes } from '../../aplicacion/fachada-reportes/fachada-reportes';
import { Reportes } from '../reportes/reportes';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/reportes/<pantalla>).
// Hoy hay una sola pantalla; `path` queda para las que se agreguen.
@Component({
  selector: 'micro-reportes-raiz',
  imports: [Reportes],
  providers: [FachadaReportes], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/reportes.css',
})
export class Raiz {
  readonly path = input('');
}
