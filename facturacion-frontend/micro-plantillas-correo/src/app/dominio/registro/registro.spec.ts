import { LONGITUD_MAXIMA_NOMBRE, ordenarPorNombre, validarNombre } from './registro';

describe('validarNombre', () => {
  it('deberia exigir el nombre', () => {
    expect(validarNombre('   ')).toBe('El nombre es obligatorio.');
  });

  it('deberia limitar la longitud', () => {
    expect(validarNombre('x'.repeat(LONGITUD_MAXIMA_NOMBRE + 1))).toContain(`${LONGITUD_MAXIMA_NOMBRE}`);
  });

  it('deberia aceptar un nombre valido', () => {
    expect(validarNombre(' Ana ')).toBeNull();
  });
});

describe('ordenarPorNombre', () => {
  it('deberia ordenar respetando los acentos sin modificar la lista original', () => {
    const registros = [
      { id: '2', nombre: 'Óscar' },
      { id: '1', nombre: 'Ana' },
      { id: '3', nombre: 'Pedro' },
    ];
    expect(ordenarPorNombre(registros).map((r) => r.id)).toEqual(['1', '2', '3']);
    expect(registros[0].id).toBe('2');
  });
});
