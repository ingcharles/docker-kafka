import { describe, expect, it } from 'vitest';
import { ERROR_AMBIENTE, ERROR_DIRECCION_MATRIZ, ERROR_RAZON_SOCIAL, ERROR_RUC, validarNuevaEmpresa } from './empresas';

const VALIDA = { ruc: '1790012345001', razonSocial: 'Mi empresa', nombreComercial: '', direccionMatriz: 'Quito', obligadoContabilidad: false, ambiente: '1' };

describe('validarNuevaEmpresa', () => {
  it('deberia aceptar los datos completos', () => {
    expect(validarNuevaEmpresa(VALIDA)).toEqual([]);
  });

  it('deberia pedir un RUC de 13 digitos', () => {
    expect(validarNuevaEmpresa({ ...VALIDA, ruc: '123' })).toEqual([ERROR_RUC]);
  });

  it('deberia pedir razon social, direccion y ambiente', () => {
    expect(validarNuevaEmpresa({ ...VALIDA, razonSocial: ' ', direccionMatriz: '', ambiente: '' })).toEqual([ERROR_RAZON_SOCIAL, ERROR_DIRECCION_MATRIZ, ERROR_AMBIENTE]);
  });
});
