import { describe, expect, it } from 'vitest';
import { crearErrorApi, ErrorApi, ESTADO_SIN_CONEXION, obtenerMensajeDeError } from './error-api';

describe('crearErrorApi', () => {
  it('deberia leer el codigo y el mensaje del catalogo del backend', () => {
    const error = crearErrorApi(409, { codigo: 'COM-409', message: 'Ya existe', details: ['campo'] });
    expect(error.codigo).toBe('COM-409');
    expect(error.message).toBe('Ya existe');
    expect(error.detalles).toEqual(['campo']);
  });

  it('deberia aceptar los nombres en espanol', () => {
    const error = crearErrorApi(400, { code: 'X-1', mensaje: 'Dato inválido', detalles: ['a', 3] });
    expect(error.codigo).toBe('X-1');
    expect(error.message).toBe('Dato inválido');
    expect(error.detalles).toEqual(['a']);
  });

  it('deberia usar un mensaje generico si el cuerpo no trae texto', () => {
    const error = crearErrorApi(500, 'no es json');
    expect(error.codigo).toBeUndefined();
    expect(error.message).toContain('error inesperado');
  });

  it('deberia avisar que no hay conexion cuando el estado es cero', () => {
    expect(crearErrorApi(ESTADO_SIN_CONEXION, null).message).toContain('No se pudo conectar');
  });

  it('deberia reconocer los estados 401 y 403', () => {
    expect(crearErrorApi(401, {}).esNoAutorizado()).toBe(true);
    expect(crearErrorApi(403, {}).esSinPermiso()).toBe(true);
    expect(crearErrorApi(404, {}).esNoAutorizado()).toBe(false);
  });
});

describe('obtenerMensajeDeError', () => {
  it('deberia mostrar el campo y el motivo de cada detalle de la validacion', () => {
    const error = new ErrorApi(400, 'GEN-400-001', 'Falló la validación', ['registrarEntrada.request.costoUnitario: must be greater than 0.0']);
    expect(obtenerMensajeDeError(error)).toBe('Falló la validación: costoUnitario: must be greater than 0.0 (GEN-400-001)');
  });

  it('deberia incluir el codigo para soporte', () => {
    expect(obtenerMensajeDeError(new ErrorApi(409, 'COM-409', 'Ya existe'))).toBe('Ya existe (COM-409)');
  });

  it('deberia mostrar solo el texto si no hay codigo', () => {
    expect(obtenerMensajeDeError(new ErrorApi(500, undefined, 'Falló'))).toBe('Falló');
  });

  it('deberia ocultar los errores que no son de la API', () => {
    expect(obtenerMensajeDeError(new Error('TypeError: x is undefined'))).toContain('error inesperado');
  });
});
