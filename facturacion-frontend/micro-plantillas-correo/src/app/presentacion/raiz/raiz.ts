import { Component, ViewEncapsulation, input } from '@angular/core';
import { FachadaRegistros } from '../../aplicacion/fachada-registros/fachada-registros';
import { ListadoRegistros } from '../listado-registros/listado-registros';
import { NuevoRegistro } from '../nuevo-registro/nuevo-registro';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/plantillas-correo/<pantalla>).
@Component({
  selector: 'micro-plantillas-correo-raiz',
  imports: [ListadoRegistros, NuevoRegistro],
  providers: [FachadaRegistros], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../estilos/general.css',
})
export class Raiz {
  readonly path = input('');
}
