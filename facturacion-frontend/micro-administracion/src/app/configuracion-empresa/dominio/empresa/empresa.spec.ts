import { armarOpcionesColorRide, ERROR_AGENTE_RETENCION, ERROR_AMBIENTE, ERROR_CODIGO_DEFECTO, ERROR_COLOR, ERROR_CONTRIBUYENTE_ESPECIAL, ERROR_DIRECCION_MATRIZ, ERROR_GRAN_CONTRIBUYENTE, ERROR_RAZON_SOCIAL, validarColor, validarEmpresa } from './empresa';
import type { DatosEmpresa } from './tipos/datos-empresa';

const VALIDA: DatosEmpresa = {
  razonSocial: 'PRUEBA CLIENTES', nombreComercial: null, direccionMatriz: 'QUITO', obligadoContabilidad: false,
  contribuyenteEspecial: false, numeroContribuyenteEspecial: null, esGranContribuyente: false,
  numeroResolucionGranContribuyente: null, agenteRetencion: null, regimenRimpe: null, ambiente: 'PRUEBAS', establecimientoDefecto: '001', puntoEmisionDefecto: '001', activo: true,
};

describe('validarEmpresa', () => {
  it('deberia aceptar los datos completos', () => {
    expect(validarEmpresa(VALIDA)).toEqual([]);
  });

  it('deberia exigir razon social y direccion', () => {
    expect(validarEmpresa({ ...VALIDA, razonSocial: ' ', direccionMatriz: '' })).toEqual([ERROR_RAZON_SOCIAL, ERROR_DIRECCION_MATRIZ]);
  });

  it('deberia exigir el ambiente', () => {
    expect(validarEmpresa({ ...VALIDA, ambiente: ' ' })).toEqual([ERROR_AMBIENTE]);
  });

  it('deberia pedir la resolucion cuando es contribuyente especial o gran contribuyente', () => {
    expect(validarEmpresa({ ...VALIDA, contribuyenteEspecial: true })).toEqual([ERROR_CONTRIBUYENTE_ESPECIAL]);
    expect(validarEmpresa({ ...VALIDA, esGranContribuyente: true, numeroResolucionGranContribuyente: '' })).toEqual([ERROR_GRAN_CONTRIBUYENTE]);
    expect(validarEmpresa({ ...VALIDA, contribuyenteEspecial: true, numeroContribuyenteEspecial: '5368' })).toEqual([]);
  });

  it('deberia aceptar agente de retencion sin ceros a la izquierda y los dos regimenes RIMPE', () => {
    expect(validarEmpresa({ ...VALIDA, agenteRetencion: '1', regimenRimpe: 'RIMPE' })).toEqual([]);
    expect(validarEmpresa({ ...VALIDA, agenteRetencion: '12345678', regimenRimpe: 'NEGOCIO_POPULAR' })).toEqual([]);
  });

  it('deberia rechazar una resolucion de agente con cero inicial, letras o mas de ocho digitos', () => {
    expect(validarEmpresa({ ...VALIDA, agenteRetencion: '0123' })).toEqual([ERROR_AGENTE_RETENCION]);
    expect(validarEmpresa({ ...VALIDA, agenteRetencion: 'NAC-1' })).toEqual([ERROR_AGENTE_RETENCION]);
    expect(validarEmpresa({ ...VALIDA, agenteRetencion: '123456789' })).toEqual([ERROR_AGENTE_RETENCION]);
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

describe('armarOpcionesColorRide', () => {
  const COLORES = [{ valor: '#1d4ed8', texto: 'Azul' }];

  it('deberia ofrecer el de la plataforma y los del catalogo', () => {
    expect(armarOpcionesColorRide(COLORES, '#1d4ed8').map((color) => color.texto)).toEqual(['El de la plataforma (índigo)', 'Azul']);
  });

  it('deberia conservar un tono guardado que no esta en el catalogo', () => {
    expect(armarOpcionesColorRide(COLORES, '#123456').at(-1)).toEqual({ valor: '#123456', texto: 'Personalizado (#123456)' });
  });
});
