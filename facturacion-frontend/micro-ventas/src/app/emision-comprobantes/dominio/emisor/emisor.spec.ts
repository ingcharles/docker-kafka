import { armarLeyendasEmisor } from './emisor';
import type { EmpresaEmisora } from './interfaces/empresa-emisora';

const EMPRESA: EmpresaEmisora = {
  id: 'e-1', ruc: '1722039953001', razonSocial: 'COMERCIAL ANDES S.A.', nombreComercial: null, direccionMatriz: 'Quito',
  obligadoContabilidad: true, contribuyenteEspecial: false, numeroContribuyenteEspecial: null, esGranContribuyente: false,
  numeroResolucionGranContribuyente: null, agenteRetencion: null, regimenRimpe: null, ambiente: 'PRUEBAS',
  establecimientoDefecto: '001', puntoEmisionDefecto: '001',
};

const RIMPE = [
  { codigo: 'RIMPE', descripcion: 'CONTRIBUYENTE RÉGIMEN RIMPE' },
  { codigo: 'NEGOCIO_POPULAR', descripcion: 'CONTRIBUYENTE NEGOCIO POPULAR - RÉGIMEN RIMPE' },
];

describe('armarLeyendasEmisor', () => {
  it('deberia no poner leyendas cuando no es agente de retencion ni RIMPE', () => {
    expect(armarLeyendasEmisor(EMPRESA, RIMPE)).toEqual([]);
  });

  it('deberia poner la resolucion de agente de retencion y la leyenda del regimen como el RIDE', () => {
    expect(armarLeyendasEmisor({ ...EMPRESA, agenteRetencion: '1', regimenRimpe: 'NEGOCIO_POPULAR' }, RIMPE)).toEqual([
      'Agente de Retención Resolución No. 1',
      'CONTRIBUYENTE NEGOCIO POPULAR - RÉGIMEN RIMPE',
    ]);
    expect(armarLeyendasEmisor({ ...EMPRESA, regimenRimpe: 'RIMPE' }, RIMPE)).toEqual(['CONTRIBUYENTE RÉGIMEN RIMPE']);
  });
});
