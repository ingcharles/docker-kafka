import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { RepositorioMiPlanEnMemoria, ShellEnMemoria } from '../../aplicacion/dobles-en-memoria';
import { FachadaMiPlan } from '../../aplicacion/fachada-mi-plan/fachada-mi-plan';
import { REPOSITORIO_MI_PLAN, SHELL } from '../../aplicacion/puertos';
import type { PlanVigente } from '../../dominio/plan/interfaces/plan-vigente';
import { MiPlan } from './mi-plan';

const PLAN: PlanVigente = {
  id: 's-1', establecimiento: null, planDescripcion: 'Emprende mensual', comprobantesIncluidos: 50,
  consumidos: 8, disponibles: 42, vigenteDesde: '2026-03-01', vigenteHasta: '2026-03-31',
};

async function pintar(planes: readonly PlanVigente[]): Promise<string> {
  TestBed.configureTestingModule({
    providers: [
      FachadaMiPlan,
      { provide: REPOSITORIO_MI_PLAN, useValue: new RepositorioMiPlanEnMemoria([...planes]) },
      { provide: SHELL, useValue: new ShellEnMemoria(['configuracion-empresa:read']) },
    ],
  });
  const fixture = TestBed.createComponent(MiPlan);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).textContent ?? '';
}

describe('MiPlan', () => {
  it('deberia mostrar el consumo, lo disponible y que vale para todos los establecimientos', async () => {
    const texto = await pintar([PLAN]);

    expect(texto).toContain('Emprende mensual');
    expect(texto).toContain('8 de 50');
    expect(texto).toContain('42');
    expect(texto).toContain('Todos');
    expect(texto).not.toContain('Se agotó el cupo');
  });

  it('deberia avisar que se agoto el cupo', async () => {
    expect(await pintar([{ ...PLAN, consumidos: 50, disponibles: 0 }])).toContain('Se agotó el cupo');
  });

  it('deberia decir que la empresa no tiene un plan vigente', async () => {
    expect(await pintar([])).toContain('no tiene un plan vigente');
  });
});
