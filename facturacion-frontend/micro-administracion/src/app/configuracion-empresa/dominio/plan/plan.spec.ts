import type { PlanVigente } from './interfaces/plan-vigente';
import { describirConsumo, describirDisponibles, describirEstablecimiento, describirVigencia, estaSinCupo, TEXTO_SIN_TOPE, TEXTO_TODOS_LOS_ESTABLECIMIENTOS } from './plan';

const PLAN: PlanVigente = {
  id: 's-1', establecimiento: null, planDescripcion: 'Emprende mensual', comprobantesIncluidos: 50,
  consumidos: 8, disponibles: 42, vigenteDesde: '2026-03-01', vigenteHasta: '2026-03-31',
};
const SIN_TOPE: PlanVigente = { ...PLAN, establecimiento: '002', comprobantesIncluidos: null, disponibles: null };

describe('plan vigente', () => {
  it('deberia describir el cupo con tope y sin tope', () => {
    expect(describirConsumo(PLAN)).toBe('8 de 50');
    expect(describirDisponibles(PLAN)).toBe('42');
    expect(describirConsumo(SIN_TOPE)).toBe('8');
    expect(describirDisponibles(SIN_TOPE)).toBe(TEXTO_SIN_TOPE);
  });

  it('deberia decir si vale para todos los establecimientos', () => {
    expect(describirEstablecimiento(PLAN)).toBe(TEXTO_TODOS_LOS_ESTABLECIMIENTOS);
    expect(describirEstablecimiento(SIN_TOPE)).toBe('002');
  });

  it('deberia mostrar la vigencia sin correr el dia', () => {
    const vigencia = describirVigencia(PLAN);

    expect(vigencia).toContain('1 mar');
    expect(vigencia).toContain('31 mar');
  });

  it('deberia avisar solo cuando ningun plan tiene cupo', () => {
    const agotado = { ...PLAN, consumidos: 50, disponibles: 0 };

    expect(estaSinCupo([agotado])).toBe(true);
    expect(estaSinCupo([agotado, PLAN])).toBe(false);
    expect(estaSinCupo([agotado, SIN_TOPE])).toBe(false);
    expect(estaSinCupo([])).toBe(false);
  });
});
