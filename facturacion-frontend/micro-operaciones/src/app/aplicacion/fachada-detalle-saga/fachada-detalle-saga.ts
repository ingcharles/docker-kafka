import { Injectable, computed, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { ListaCatalogo } from '@facturacion-frontend/ui';
import type { Saga } from '../../dominio/saga/interfaces/saga';
import { armarLineaDeTiempo, puedeReintentar } from '../../dominio/saga/saga';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { ACCIONES_SAGAS, CATALOGOS_PASOS_SAGA, CATALOGO_ESTADOS_SAGA, LECTURA_SAGAS } from '../puertos';

export const AVISO_REINTENTO = 'Se volvió a enviar el último paso de la saga. Actualiza en unos segundos para ver el avance.';
const RUTA_SAGAS = 'sagas';

// Caso de uso "detalle de una saga": su estado, su línea de tiempo y reintentarla si se atascó.
@Injectable()
export class FachadaDetalleSaga extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_SAGAS);
  private readonly acciones = inject(ACCIONES_SAGAS);
  private readonly catalogoEstados = inject(CATALOGO_ESTADOS_SAGA);

  readonly estados = new ListaCatalogo(() => this.catalogoEstados.listar());
  private readonly catalogosPasos = inject(CATALOGOS_PASOS_SAGA);
  readonly pasos = new ListaCatalogo(() => this.catalogosPasos.listarPasos());
  readonly estadosPaso = new ListaCatalogo(() => this.catalogosPasos.listarEstadosPaso());
  readonly saga = signal<Saga | null>(null);
  readonly cargando = signal(false);
  readonly errorCarga = signal<string | undefined>(undefined);

  readonly lineaDeTiempo = computed(() => {
    const saga = this.saga();
    return saga ? armarLineaDeTiempo(saga, { pasos: this.pasos.elementos(), estados: this.estadosPaso.elementos() }) : [];
  });
  /** Reintentar es de quien puede escribir en operaciones, y solo tiene sentido en una saga detenida. */
  readonly reintentable = computed(() => {
    const saga = this.saga();
    return this.puedeEscribir() && saga !== null && puedeReintentar(saga.state);
  });

  async cargar(comprobanteId: string): Promise<void> {
    this.cargando.set(true);
    this.errorCarga.set(undefined);
    try {
      this.saga.set(await this.lectura.obtener(comprobanteId));
    } catch (error) {
      this.saga.set(null);
      this.errorCarga.set(obtenerMensajeDeError(error));
    } finally {
      this.cargando.set(false);
    }
  }

  async reintentar(): Promise<boolean> {
    const saga = this.saga();
    if (saga === null) {
      return false;
    }
    const reintentada = await this.ejecutar(AVISO_REINTENTO, () => this.acciones.reintentar(saga.comprobanteId));
    if (reintentada) {
      await this.cargar(saga.comprobanteId);
    }
    return reintentada;
  }

  volverAlListado(): void {
    this.shell.navegar(RUTA_SAGAS);
  }
}
