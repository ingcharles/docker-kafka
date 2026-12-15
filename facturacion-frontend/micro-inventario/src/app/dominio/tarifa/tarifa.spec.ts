import { IMPUESTO_ICE, IMPUESTO_IVA, describirCodigoIva, describirTarifa, filtrarPorImpuesto } from './tarifa';
import type { TarifaImpuesto } from './interfaces/tarifa-impuesto';

const TARIFAS: TarifaImpuesto[] = [
  { impuestoCodigo: '2', codigoPorcentaje: '0', descripcion: '0%', tarifa: 0 },
  { impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: '15%', tarifa: 15 },
  { impuestoCodigo: '3', codigoPorcentaje: '3011', descripcion: 'Cigarrillos', tarifa: 0.16 },
];

describe('tarifa', () => {
  it('deberia filtrar por impuesto', () => {
    expect(filtrarPorImpuesto(TARIFAS, IMPUESTO_IVA).map((t) => t.codigoPorcentaje)).toEqual(['0', '4']);
    expect(filtrarPorImpuesto(TARIFAS, IMPUESTO_ICE)).toHaveLength(1);
  });

  it('deberia describir la tarifa y un codigo de IVA', () => {
    expect(describirTarifa(TARIFAS[1])).toBe('15% (4)');
    expect(describirCodigoIva(TARIFAS, '4')).toBe('15%');
    expect(describirCodigoIva(TARIFAS, '8')).toBe('8');
  });
});
