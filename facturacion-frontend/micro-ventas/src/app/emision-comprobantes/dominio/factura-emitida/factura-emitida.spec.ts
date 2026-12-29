import { convertirAFacturasEmitidas, elegirFiltrosFactura } from './factura-emitida';

const FILA = {
  id: '1', estado: 'AUTORIZADO', establecimiento: '001', puntoEmision: '002', secuencial: '000000123', fechaEmision: '2026-12-02T03:00:00Z',
  numeroAutorizacion: '999', compradorTipoIdentificacion: '05', compradorIdentificacion: '1710034065', compradorRazonSocial: 'Ana',
  compradorDireccion: null, compradorCorreo: null, importeTotal: 10,
};

describe('factura emitida', () => {
  it('deberia buscar cualquier parte del numero, y tambien por cedula o RUC si puede serlo', () => {
    expect(elegirFiltrosFactura('1710034065')).toEqual([{ numero: '1710034065' }, { identificacionComprador: '1710034065' }]);
    expect(elegirFiltrosFactura('001-002-000000123')).toEqual([{ numero: '001-002-000000123' }]);
    expect(elegirFiltrosFactura('7')).toEqual([{ numero: '7' }]);
    expect(elegirFiltrosFactura('ana')).toEqual([{ q: 'ana' }]);
  });

  it('deberia dejar solo las autorizadas y usar la fecha de Ecuador', () => {
    const facturas = convertirAFacturasEmitidas([FILA, { ...FILA, id: '2', estado: 'RECHAZADO' }]);

    expect(facturas).toHaveLength(1);
    expect(facturas[0]).toMatchObject({ numero: '001-002-000000123', fecha: '2026-12-01', direccion: '' });
  });
});
