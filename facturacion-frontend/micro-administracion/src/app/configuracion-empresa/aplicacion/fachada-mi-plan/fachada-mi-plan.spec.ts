import { TestBed } from '@angular/core/testing';
import type { PlanVigente } from '../../dominio/plan/interfaces/plan-vigente';
import { RepositorioMiPlanEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_MI_PLAN, SHELL } from '../puertos';
import { FachadaMiPlan } from './fachada-mi-plan';

const PLAN: PlanVigente = {
  id: 's-1', establecimiento: null, planDescripcion: 'Emprende mensual', comprobantesIncluidos: 50,
  consumidos: 50, disponibles: 0, vigenteDesde: '2026-03-01', vigenteHasta: '2026-03-31',
};

function crear(repositorio: RepositorioMiPlanEnMemoria) {
  TestBed.configureTestingModule({
    providers: [
      FachadaMiPlan,
      { provide: REPOSITORIO_MI_PLAN, useValue: repositorio },
      { provide: SHELL, useValue: new ShellEnMemoria(['configuracion-empresa:read']) },
    ],
  });
  return TestBed.inject(FachadaMiPlan);
}

describe('FachadaMiPlan', () => {
  it('deberia cargar los planes vigentes y avisar sin cupo', async () => {
    const fachada = crear(new RepositorioMiPlanEnMemoria([PLAN]));

    await fachada.cargar();

    expect(fachada.planes()).toEqual([PLAN]);
    expect(fachada.sinCupo()).toBe(true);
    expect(fachada.errorCarga()).toBeUndefined();
    expect(fachada.cargando()).toBe(false);
  });

  it('deberia mostrar el error del servidor', async () => {
    const fachada = crear(new RepositorioMiPlanEnMemoria([], new Error('sin conexión')));

    await fachada.cargar();

    expect(fachada.planes()).toEqual([]);
    expect(fachada.errorCarga()).toBeDefined();
  });
});
