import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaCuenta } from '../../aplicacion/fachada-cuenta/fachada-cuenta';
import { FachadaPerfil } from '../../aplicacion/fachada-perfil/fachada-perfil';
import { ApiKeys } from '../api-keys/api-keys';
import { MiPerfil } from '../mi-perfil/mi-perfil';
import { MisEmpresas } from '../mis-empresas/mis-empresas';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/cuenta-usuario/<pantalla>).
@Component({
  selector: 'micro-cuenta-usuario-raiz',
  imports: [Confirmacion, MisEmpresas, ApiKeys, MiPerfil],
  providers: [FachadaCuenta, FachadaPerfil], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/cuenta-usuario.css',
})
export class Raiz {
  readonly path = input('');
}
