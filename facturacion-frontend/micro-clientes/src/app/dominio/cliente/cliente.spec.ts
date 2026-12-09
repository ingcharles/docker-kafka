import { ERROR_TIPO_IDENTIFICACION, TIPO_CEDULA, TIPO_PASAPORTE, TIPO_RUC, armarErrorLongitud } from '@facturacion-frontend/comun';
import {
  ERROR_CORREO, ERROR_LONGITUD_CORREO, ERROR_LONGITUD_DIRECCION, ERROR_LONGITUD_RAZON_SOCIAL, ERROR_LONGITUD_TELEFONO,
  ERROR_RAZON_SOCIAL, LONGITUD_MAXIMA_CORREO, LONGITUD_MAXIMA_DIRECCION, LONGITUD_MAXIMA_RAZON_SOCIAL,
  LONGITUD_MAXIMA_TELEFONO, TIPOS_IDENTIFICACION_CLIENTE, convertirADatos, obtenerNombreTipoIdentificacion,
  validarCliente, type Cliente, type DatosCliente,
} from './cliente';

const VALIDO: DatosCliente = {
  tipoIdentificacion: TIPO_CEDULA,
  identificacion: '1710034065',
  razonSocial: 'Ana Pérez',
  correo: 'ana@correo.ec',
  direccion: '',
  telefono: '',
};

describe('cliente', () => {
  it('deberia aceptar un cliente bien formado, con o sin correo', () => {
    expect(validarCliente(VALIDO)).toEqual([]);
    expect(validarCliente({ ...VALIDO, correo: '  ' })).toEqual([]);
    expect(validarCliente({ ...VALIDO, tipoIdentificacion: TIPO_PASAPORTE, identificacion: 'AB12345' })).toEqual([]);
  });

  it('deberia validar la identificacion con la regla comun', () => {
    expect(validarCliente({ ...VALIDO, tipoIdentificacion: '' })).toContain(ERROR_TIPO_IDENTIFICACION);
    expect(validarCliente({ ...VALIDO, tipoIdentificacion: TIPO_RUC })).toContain(armarErrorLongitud(13));
  });

  it('deberia exigir la razon social y un correo valido', () => {
    expect(validarCliente({ ...VALIDO, razonSocial: ' ' })).toEqual([ERROR_RAZON_SOCIAL]);
    expect(validarCliente({ ...VALIDO, correo: 'sin-arroba' })).toEqual([ERROR_CORREO]);
  });

  it('deberia rechazar textos mas largos que los de la API', () => {
    const largo = (n: number) => 'x'.repeat(n + 1);
    expect(
      validarCliente({
        ...VALIDO,
        razonSocial: largo(LONGITUD_MAXIMA_RAZON_SOCIAL),
        correo: largo(LONGITUD_MAXIMA_CORREO),
        direccion: largo(LONGITUD_MAXIMA_DIRECCION),
        telefono: largo(LONGITUD_MAXIMA_TELEFONO),
      }),
    ).toEqual([ERROR_LONGITUD_RAZON_SOCIAL, ERROR_LONGITUD_CORREO, ERROR_LONGITUD_DIRECCION, ERROR_LONGITUD_TELEFONO]);
  });

  it('deberia nombrar los tipos y dejar fuera al consumidor final', () => {
    expect(TIPOS_IDENTIFICACION_CLIENTE.map(obtenerNombreTipoIdentificacion)).toEqual([
      'RUC', 'Cédula', 'Pasaporte', 'Identificación del exterior',
    ]);
    expect(obtenerNombreTipoIdentificacion('07')).toBe('07');
  });

  it('deberia convertir un cliente guardado en datos del formulario', () => {
    const cliente: Cliente = {
      id: 'c1', tipoIdentificacion: TIPO_CEDULA, identificacion: '1710034065', razonSocial: 'Ana', correo: null,
      direccion: 'Quito', telefono: null, activo: true, creadoEn: '2026-12-08T10:00:00Z',
    };
    expect(convertirADatos(cliente)).toEqual({
      tipoIdentificacion: TIPO_CEDULA, identificacion: '1710034065', razonSocial: 'Ana', correo: '', direccion: 'Quito', telefono: '',
    });
  });
});
