import { ERROR_CODIGO, ERROR_DIRECCION, ERROR_TIPO, validarEstablecimiento, validarPuntoEmision } from './establecimiento';

describe('validarEstablecimiento', () => {
  it('deberia aceptar un establecimiento completo', () => {
    expect(validarEstablecimiento({ codigo: '002', direccion: 'Cuenca', tipo: 'SUCURSAL', activo: true })).toEqual([]);
  });

  it('deberia señalar cada campo incorrecto', () => {
    expect(validarEstablecimiento({ codigo: '2', direccion: ' ', tipo: 'X' as never, activo: true })).toEqual([
      ERROR_CODIGO, ERROR_DIRECCION, ERROR_TIPO,
    ]);
  });
});

describe('validarPuntoEmision', () => {
  it('deberia exigir un codigo de tres digitos', () => {
    expect(validarPuntoEmision({ codigo: '001', descripcion: '', activo: true })).toEqual([]);
    expect(validarPuntoEmision({ codigo: 'ab1', descripcion: '', activo: true })).toEqual([ERROR_CODIGO]);
  });
});
