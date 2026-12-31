import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { RepositorioMiPlan } from '../../aplicacion/interfaces/repositorio-mi-plan';
import type { PlanVigente } from '../../dominio/plan/interfaces/plan-vigente';
import { obtenerConfiguracion } from '../configuracion/configuracion';

// Adaptador HTTP del puerto RepositorioMiPlan: comprobantes-service responde según la empresa de la credencial.
@Injectable()
export class RepositorioMiPlanHttp implements RepositorioMiPlan {
  private readonly http = inject(HttpClient);

  async listarVigentes(): Promise<readonly PlanVigente[]> {
    const { apiCatalogosUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get<readonly PlanVigente[]>(`${apiCatalogosUrl}/mi-plan`));
  }
}
