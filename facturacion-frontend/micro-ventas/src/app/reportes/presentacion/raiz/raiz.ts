import { Component, ViewEncapsulation, input } from '@angular/core';
import { FachadaReportes } from '../../aplicacion/fachada-reportes/fachada-reportes';
import { FachadaTablero } from '../../aplicacion/fachada-tablero/fachada-tablero';
import { Tablero } from '../tablero/tablero';
import { Reportes } from '../reportes/reportes';

// Raíz del Web Component: el atributo "path" que pone el shell (/<modulo>/<reporte>) es el id del reporte que se abre.
@Component({
  selector: 'micro-reportes-raiz',
  imports: [Reportes, Tablero],
  providers: [FachadaReportes, FachadaTablero], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/reportes.css',
})
export class Raiz {
  readonly path = input('');
}
