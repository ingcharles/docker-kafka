import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaMenu } from '../../aplicacion/fachada-menu/fachada-menu';
import { FachadaPersonas } from '../../aplicacion/fachada-personas/fachada-personas';
import { FachadaRoles } from '../../aplicacion/fachada-roles/fachada-roles';
import { Menu } from '../menu/menu';
import { Personas } from '../personas/personas';
import { Roles } from '../roles/roles';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/administracion-accesos/<pantalla>).
@Component({
  selector: 'micro-administracion-accesos-raiz',
  imports: [Confirmacion, Menu, Personas, Roles],
  providers: [FachadaMenu, FachadaPersonas, FachadaRoles], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../estilos/general.css',
})
export class Raiz {
  readonly path = input('');
}
