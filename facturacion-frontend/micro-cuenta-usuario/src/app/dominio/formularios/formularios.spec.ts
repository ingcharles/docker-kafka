import {
  ERROR_CONTRASENA_CONFIRMACION, ERROR_CONTRASENA_IGUAL, ERROR_CONTRASENA_LONGITUD, ERROR_ESTABLECIMIENTO, ERROR_EXPIRACION,
  ERROR_NOMBRE, ERROR_PUNTO_EMISION, ERROR_RUC, validarCambioContrasena, validarNuevaApiKey, validarPerfil,
} from './formularios';

const valida = { nombre: 'integracion', ruc: '1722039953001', expiracionEnDias: 365 };

describe('validarNuevaApiKey', () => {
  it('deberia aceptar una api-key de toda la empresa', () => {
    expect(validarNuevaApiKey(valida)).toEqual([]);
  });
  it('deberia aceptar una acotada a establecimiento y punto de emision', () => {
    expect(validarNuevaApiKey({ ...valida, establecimiento: '001', puntoEmision: '002' })).toEqual([]);
  });
  it('deberia rechazar nombre vacio, ruc corto y expiracion fuera de rango', () => {
    expect(validarNuevaApiKey({ nombre: '  ', ruc: '123', expiracionEnDias: -1 })).toEqual([ERROR_NOMBRE, ERROR_RUC, ERROR_EXPIRACION]);
    expect(validarNuevaApiKey({ ...valida, expiracionEnDias: 4000 })).toEqual([ERROR_EXPIRACION]);
    expect(validarNuevaApiKey({ ...valida, expiracionEnDias: 1.5 })).toEqual([ERROR_EXPIRACION]);
  });
  it('deberia aceptar cero como sin expiracion', () => {
    expect(validarNuevaApiKey({ ...valida, expiracionEnDias: 0 })).toEqual([]);
  });
  it('deberia exigir codigos de 3 digitos y establecimiento para el punto de emision', () => {
    expect(validarNuevaApiKey({ ...valida, establecimiento: '1' })).toEqual([ERROR_ESTABLECIMIENTO]);
    expect(validarNuevaApiKey({ ...valida, puntoEmision: '001' })).toEqual([ERROR_PUNTO_EMISION]);
    expect(validarNuevaApiKey({ ...valida, establecimiento: '001', puntoEmision: 'ab' })).toEqual([ERROR_PUNTO_EMISION]);
  });
});

describe('validarPerfil', () => {
  it('deberia exigir nombres y apellidos', () => {
    expect(validarPerfil({ nombres: 'Ana', apellidos: 'Paz' })).toEqual([]);
    expect(validarPerfil({ nombres: ' ', apellidos: '' })).toHaveLength(2);
  });
});

describe('validarCambioContrasena', () => {
  it('deberia aceptar una contrasena nueva distinta y confirmada', () => {
    expect(validarCambioContrasena({ passwordActual: 'vieja', passwordNueva: 'NuevaClave1' }, 'NuevaClave1')).toEqual([]);
  });
  it('deberia rechazar longitud, igualdad y confirmacion distinta', () => {
    expect(validarCambioContrasena({ passwordActual: 'x', passwordNueva: 'corta' }, 'corta')).toEqual([ERROR_CONTRASENA_LONGITUD]);
    expect(validarCambioContrasena({ passwordActual: 'ClaveNueva1', passwordNueva: 'ClaveNueva1' }, 'ClaveNueva1')).toEqual([ERROR_CONTRASENA_IGUAL]);
    expect(validarCambioContrasena({ passwordActual: 'a', passwordNueva: 'NuevaClave1' }, 'otra')).toEqual([ERROR_CONTRASENA_CONFIRMACION]);
    expect(validarCambioContrasena({ passwordActual: '', passwordNueva: 'NuevaClave1' }, 'NuevaClave1')).toHaveLength(1);
  });
});
