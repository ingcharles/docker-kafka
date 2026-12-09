import { describe, expect, it } from 'vitest';
import {
  ERROR_CONSUMIDOR_FINAL, ERROR_IDENTIFICACION_VACIA, ERROR_NUMERO_CONSUMIDOR_FINAL, ERROR_TIPO_IDENTIFICACION,
  IDENTIFICACION_CONSUMIDOR_FINAL, TIPO_CEDULA, TIPO_CONSUMIDOR_FINAL, TIPO_PASAPORTE, TIPO_RUC, armarErrorLongitud,
  validarIdentificacion,
} from './identificacion';

describe('identificacion', () => {
  it('deberia aceptar RUC, cedula, pasaporte y consumidor final bien formados', () => {
    expect(validarIdentificacion(TIPO_RUC, '1790012345001')).toEqual([]);
    expect(validarIdentificacion(TIPO_CEDULA, ' 1712345678 ')).toEqual([]);
    expect(validarIdentificacion(TIPO_PASAPORTE, 'AB-12345')).toEqual([]);
    expect(validarIdentificacion(TIPO_CONSUMIDOR_FINAL, IDENTIFICACION_CONSUMIDOR_FINAL)).toEqual([]);
  });

  it('deberia exigir la longitud y solo digitos en RUC y cedula', () => {
    expect(validarIdentificacion(TIPO_RUC, '179001234500')).toEqual([armarErrorLongitud(13)]);
    expect(validarIdentificacion(TIPO_CEDULA, '17123456A8')).toEqual([armarErrorLongitud(10)]);
  });

  it('deberia reservar el numero de consumidor final para su tipo', () => {
    expect(validarIdentificacion(TIPO_RUC, IDENTIFICACION_CONSUMIDOR_FINAL)).toEqual([ERROR_NUMERO_CONSUMIDOR_FINAL]);
    expect(validarIdentificacion(TIPO_CONSUMIDOR_FINAL, '1790012345001')).toEqual([ERROR_CONSUMIDOR_FINAL]);
  });

  it('deberia pedir tipo y numero', () => {
    expect(validarIdentificacion('', '1712345678')).toEqual([ERROR_TIPO_IDENTIFICACION]);
    expect(validarIdentificacion(TIPO_CEDULA, '  ')).toEqual([ERROR_IDENTIFICACION_VACIA]);
  });
});
