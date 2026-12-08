import {
  type DatosEmpresa, ERROR_AMBIENTE, ERROR_CODIGO_DEFECTO, ERROR_COLOR, ERROR_CONTRIBUYENTE_ESPECIAL, ERROR_DIRECCION_MATRIZ,
  ERROR_GRAN_CONTRIBUYENTE, ERROR_RAZON_SOCIAL, validarColor, validarEmpresa,
} from './empresa';

const VALIDA: DatosEmpresa = {
  razonSocial: 'PRUEBA CLIENTES', nombreComercial: null, direccionMatriz: 'QUITO', obligadoContabilidad: false,
  contribuyenteEspecial: false, numeroContribuyenteEspecial: null, esGranContribuyente: false,
  numeroResolucionGranContribuyente: null, ambiente: 'PRUEBAS', establecimientoDefecto: '001', puntoEmisionDefecto: '001', activo: true,
};

describe('validarEmpresa', () => {
  it('deberia aceptar los datos completos', () => {
    expect(validarEmpresa(VALIDA)).toEqual([]);
  });

  it('deberia exigir razon social y direccion', () => {
    expect(validarEmpresa({ ...VALIDA, razonSocial: ' ', direccionMatriz: '' })).toEqual([ERROR_RAZON_SOCIAL, ERROR_DIRECCION_MATRIZ]);
  });

  it('deberia rechazar un ambiente desconocido', () => {
    expect(validarEmpresa({ ...VALIDA, ambiente: 'OTRO' as never })).toEqual([ERROR_AMBIENTE]);
  });

  it('deberia pedir la resolucion cuando es contribuyente especial o gran contribuyente', () => {
    expect(validarEmpresa({ ...VALIDA, contribuyenteEspecial: true })).toEqual([ERROR_CONTRIBUYENTE_ESPECIAL]);
    expect(validarEmpresa({ ...VALIDA, esGranContribuyente: true, numeroResolucionGranContribuyente: '' })).toEqual([ERROR_GRAN_CONTRIBUYENTE]);
    expect(validarEmpresa({ ...VALIDA, contribuyenteEspecial: true, numeroContribuyenteEspecial: '5368' })).toEqual([]);
  });

  it('deberia exigir codigos por defecto de tres digitos', () => {
    expect(validarEmpresa({ ...VALIDA, establecimientoDefecto: '1' })).toEqual([ERROR_CODIGO_DEFECTO]);
  });
});

describe('validarColor', () => {
  it('deberia aceptar vacio o #rrggbb y rechazar lo demas', () => {
    expect(validarColor('')).toEqual([]);
    expect(validarColor('#1a73E8')).toEqual([]);
    expect(validarColor('azul')).toEqual([ERROR_COLOR]);
    expect(validarColor('#12345')).toEqual([ERROR_COLOR]);
  });
});
