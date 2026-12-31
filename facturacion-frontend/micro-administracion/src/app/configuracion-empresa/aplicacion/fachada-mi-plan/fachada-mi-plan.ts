import { Injectable, computed, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import type { PlanVigente } from '../../dominio/plan/interfaces/plan-vigente';
import { estaSinCupo } from '../../dominio/plan/plan';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { REPOSITORIO_MI_PLAN } from '../puertos';

// Caso de uso "mi plan": cuánto cupo de comprobantes le queda a la empresa activa. Solo consulta.
@Injectable()
export class FachadaMiPlan extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_MI_PLAN);

  readonly planes = signal<readonly PlanVigente[]>([]);
  readonly cargando = signal(false);
  readonly errorCarga = signal<string | undefined>(undefined);
  readonly sinCupo = computed(() => estaSinCupo(this.planes()));

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.errorCarga.set(undefined);
    try {
      this.planes.set(await this.repositorio.listarVigentes());
    } catch (error) {
      this.planes.set([]);
      this.errorCarga.set(obtenerMensajeDeError(error));
    } finally {
      this.cargando.set(false);
    }
  }
}
