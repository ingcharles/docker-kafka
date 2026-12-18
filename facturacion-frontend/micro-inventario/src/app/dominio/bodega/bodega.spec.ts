import { ERROR_CODIGO_BODEGA, ERROR_DESACTIVAR_PRINCIPAL, ERROR_NOMBRE_BODEGA, SIN_BODEGA, describirBodega, obtenerIdBodegaPrincipal, validarBodega } from './bodega';

const DATOS = { codigo: '001', nombre: 'Matriz', direccion: '', activa: true, esPrincipal: false };

describe('bodega', () => {
  it('deberia elegir por omision la bodega principal activa y ninguna si no hay', () => {
    const bodegas = [{ id: 'a', esPrincipal: false, activa: true }, { id: 'b', esPrincipal: true, activa: true }];
    expect(obtenerIdBodegaPrincipal(bodegas)).toBe('b');
    expect(obtenerIdBodegaPrincipal([bodegas[0]])).toBe(SIN_BODEGA);
    expect(obtenerIdBodegaPrincipal([])).toBe(SIN_BODEGA);
  });

  it('deberia aceptar una bodega con codigo y nombre', () => {
    expect(validarBodega(DATOS)).toEqual([]);
  });

  it('deberia exigir codigo y nombre', () => {
    expect(validarBodega({ ...DATOS, codigo: ' ', nombre: '' })).toEqual([ERROR_CODIGO_BODEGA, ERROR_NOMBRE_BODEGA]);
  });

  it('deberia rechazar desactivar la bodega principal', () => {
    expect(validarBodega({ ...DATOS, esPrincipal: true, activa: false })).toEqual([ERROR_DESACTIVAR_PRINCIPAL]);
    expect(validarBodega({ ...DATOS, esPrincipal: false, activa: false })).toEqual([]);
  });

  it('deberia describir la bodega con su codigo y marcar la principal', () => {
    expect(describirBodega({ codigo: '002', nombre: 'Sucursal', esPrincipal: false })).toBe('002 · Sucursal');
    expect(describirBodega({ codigo: '001', nombre: 'Matriz', esPrincipal: true })).toBe('001 · Matriz (principal)');
  });
});
