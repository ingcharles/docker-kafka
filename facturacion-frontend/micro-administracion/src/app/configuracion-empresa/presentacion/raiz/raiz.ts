import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { EmpresaActiva } from '../../aplicacion/empresa-activa/empresa-activa';
import { FachadaCertificado } from '../../aplicacion/fachada-certificado/fachada-certificado';
import { FachadaEmpresa } from '../../aplicacion/fachada-empresa/fachada-empresa';
import { FachadaEstablecimientos } from '../../aplicacion/fachada-establecimientos/fachada-establecimientos';
import { FachadaMiPlan } from '../../aplicacion/fachada-mi-plan/fachada-mi-plan';
import { Certificado } from '../certificado/certificado';
import { DatosEmpresa } from '../datos-empresa/datos-empresa';
import { Establecimientos } from '../establecimientos/establecimientos';
import { MiPlan } from '../mi-plan/mi-plan';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/configuracion-empresa/<pantalla>).
@Component({
  selector: 'micro-configuracion-empresa-raiz',
  imports: [Certificado, Confirmacion, DatosEmpresa, Establecimientos, MiPlan],
  providers: [EmpresaActiva, FachadaEmpresa, FachadaEstablecimientos, FachadaCertificado, FachadaMiPlan], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/general.css',
})
export class Raiz {
  readonly path = input('');
}
