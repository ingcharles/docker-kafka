import type { PlanVigente } from '../../dominio/plan/interfaces/plan-vigente';

export interface RepositorioMiPlan {
  listarVigentes(): Promise<readonly PlanVigente[]>;
}
