import { describe, expect, it } from 'vitest';
import { PREFIJO_BOTON, armarIdentificador, generarSufijo } from './identificador';

describe('generarSufijo', () => {
  it('deberia numerar cada prefijo por separado y no repetir', () => {
    expect(generarSufijo('prueba-a')).toBe('1');
    expect(generarSufijo('prueba-a')).toBe('2');
    expect(generarSufijo('prueba-b')).toBe('1');
  });
});

describe('armarIdentificador', () => {
  it('deberia anteponer la abreviatura del componente al identificador indicado', () => {
    expect(armarIdentificador(PREFIJO_BOTON, 'personas-agregar', '7')).toBe('btn-personas-agregar');
  });

  it('deberia usar el identificador generado cuando no se indica uno', () => {
    expect(armarIdentificador(PREFIJO_BOTON, undefined, '7')).toBe('btn-7');
  });
});
