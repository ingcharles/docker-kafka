import { Component, ViewEncapsulation, computed, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaCorreosFallidos } from '../../aplicacion/fachada-correos-fallidos/fachada-correos-fallidos';
import { FachadaDetalleSaga } from '../../aplicacion/fachada-detalle-saga/fachada-detalle-saga';
import { FachadaSagas } from '../../aplicacion/fachada-sagas/fachada-sagas';
import { CorreosFallidos } from '../correos-fallidos/correos-fallidos';
import { DetalleSaga } from '../detalle-saga/detalle-saga';
import { Sagas } from '../sagas/sagas';

/** sagas/<id> abre el detalle; correos-fallidos, el reenvío; cualquier otra ruta, el listado de sagas. */
const RUTA_DETALLE = /^sagas\/([\w-]+)$/;
const RUTA_CORREOS_FALLIDOS = 'correos-fallidos';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/operaciones/<pantalla>).
@Component({
  selector: 'micro-operaciones-raiz',
  imports: [Confirmacion, CorreosFallidos, DetalleSaga, Sagas],
  providers: [FachadaSagas, FachadaDetalleSaga, FachadaCorreosFallidos], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../estilos/general.css',
})
export class Raiz {
  readonly path = input('');
  protected readonly idDetalle = computed(() => RUTA_DETALLE.exec(this.path())?.[1] ?? null);
  protected readonly enCorreosFallidos = computed(() => this.path() === RUTA_CORREOS_FALLIDOS);
}
