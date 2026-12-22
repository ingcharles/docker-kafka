import { Injectable, inject } from '@angular/core';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import type { FiltroSagas } from '../../dominio/saga/interfaces/filtro-sagas';
import type { Saga } from '../../dominio/saga/interfaces/saga';
import { validarFiltros } from '../../dominio/saga/saga';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { CATALOGO_ESTADOS_SAGA, LECTURA_SAGAS } from '../puertos';

const ORDEN_SAGAS = 'createdAt,desc';
const RUTA_SAGAS = 'sagas';

// Caso de uso "sagas de emisión": el listado de la empresa con sus filtros y el paso al detalle de una saga.
@Injectable()
export class FachadaSagas extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_SAGAS);
  private readonly catalogoEstados = inject(CATALOGO_ESTADOS_SAGA);

  /** Los estados salen del catálogo de la base de datos, no de una lista en el código. */
  readonly estados = new ListaCatalogo(() => this.catalogoEstados.listar());

  readonly sagas = new FachadaListadoPaginado<Saga, FiltroSagas>(
    (consulta, filtros) => this.lectura.listar(consulta, filtros),
    {},
    { orden: ORDEN_SAGAS },
  );

  /** Aplica los filtros; si alguno no sirve lo dice y no consulta. */
  async filtrar(filtros: FiltroSagas): Promise<boolean> {
    const errores = validarFiltros(filtros);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    this.limpiarMensajes();
    await this.sagas.aplicarFiltros(filtros);
    return true;
  }

  abrir(saga: Saga): void {
    this.shell.navegar(`${RUTA_SAGAS}/${saga.comprobanteId}`);
  }
}
