import { ERROR_NOMBRE_CATEGORIA, admiteTipo, obtenerNombreTipoCategoria, validarCategoria } from './categoria';

describe('categoria', () => {
  it('deberia exigir el nombre', () => {
    expect(validarCategoria({ nombre: ' ', tipo: 'AMBOS', descripcion: '', activa: true })).toEqual([ERROR_NOMBRE_CATEGORIA]);
    expect(validarCategoria({ nombre: 'Bebidas', tipo: 'PRODUCTO', descripcion: '', activa: true })).toEqual([]);
  });

  it('deberia admitir solo items de su tipo y si esta activa', () => {
    expect(admiteTipo({ tipo: 'AMBOS', activa: true }, 'SERVICIO')).toBe(true);
    expect(admiteTipo({ tipo: 'PRODUCTO', activa: true }, 'PRODUCTO')).toBe(true);
    expect(admiteTipo({ tipo: 'PRODUCTO', activa: true }, 'SERVICIO')).toBe(false);
    expect(admiteTipo({ tipo: 'AMBOS', activa: false }, 'PRODUCTO')).toBe(false);
  });

  it('deberia nombrar los tipos', () => {
    expect(obtenerNombreTipoCategoria('AMBOS')).toBe('Productos y servicios');
  });
});
