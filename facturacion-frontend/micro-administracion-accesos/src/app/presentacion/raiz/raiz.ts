import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaMenu } from '../../aplicacion/fachada-menu/fachada-menu';
import { FachadaUsuarios } from '../../aplicacion/fachada-usuarios/fachada-usuarios';
import { FachadaRoles } from '../../aplicacion/fachada-roles/fachada-roles';
import { Menu } from '../menu/menu';
import { Usuarios } from '../usuarios/usuarios';
import { Roles } from '../roles/roles';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/administracion-accesos/<pantalla>).
@Component({
  selector: 'micro-administracion-accesos-raiz',
  imports: [Confirmacion, Menu, Usuarios, Roles],
  providers: [FachadaMenu, FachadaUsuarios, FachadaRoles], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../estilos/general.css',
})
export class Raiz {
  readonly path = input('');
}
