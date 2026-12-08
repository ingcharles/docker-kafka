import { describe, expect, it } from 'vitest';
import { evaluarFortaleza, esPrevisible } from './fortaleza-contrasena';

describe('evaluarFortaleza', () => {
  it('deberia devolver nivel vacio sin texto', () => {
    const fortaleza = evaluarFortaleza('');
    expect(fortaleza.nivel).toBe('vacia');
    expect(fortaleza.segmentos).toBe(0);
    expect(fortaleza.sugerencia).toContain('frase larga');
  });

  it('deberia marcar baja una contrasena corta aunque mezcle tipos', () => {
    const fortaleza = evaluarFortaleza('Ab1!');
    expect(fortaleza.nivel).toBe('baja');
    expect(fortaleza.requisitos[0]).toMatchObject({ cumplido: false, obligatorio: true });
  });

  it('deberia marcar baja una contrasena larga de un solo tipo de caracter', () => {
    expect(evaluarFortaleza('solominusculas').nivel).toBe('baja');
  });

  it('deberia marcar media una contrasena con letras y numeros', () => {
    const fortaleza = evaluarFortaleza('Clavenueva7');
    expect(fortaleza.nivel).toBe('media');
    expect(fortaleza.etiqueta).toBe('Media');
    expect(fortaleza.sugerencia).toContain('carácter especial');
  });

  it('deberia marcar alta una contrasena larga con todos los tipos', () => {
    const fortaleza = evaluarFortaleza('Mi-Gato#Come7Atunes');
    expect(fortaleza.nivel).toBe('alta');
    expect(fortaleza.segmentos).toBe(4);
    expect(fortaleza.sugerencia).toBe('');
    expect(fortaleza.requisitos.every((requisito) => requisito.cumplido)).toBe(true);
  });

  it('deberia no pasar de media una contrasena completa pero previsible', () => {
    const fortaleza = evaluarFortaleza('Password#12345678');
    expect(fortaleza.nivel).toBe('media');
    expect(fortaleza.sugerencia).toContain('Evita repeticiones');
  });

  it('deberia contar como especial cualquier simbolo imprimible, tambien con acentos en las letras', () => {
    expect(evaluarFortaleza('Ñandú-Rápido9Veloz').nivel).toBe('alta');
  });

  it('deberia exigir la longitud maxima de la API', () => {
    const fortaleza = evaluarFortaleza(`Aa1!${'x1Y2'.repeat(20)}`);
    expect(fortaleza.requisitos[0].cumplido).toBe(false);
    expect(fortaleza.nivel).toBe('baja');
  });
});

describe('esPrevisible', () => {
  it.each(['aaaaTT99!!', 'Abcd#9Zq8', 'qwerty!A1b2', 'Xx1!Xx1!', 'MiPassword9'])('deberia detectar %s', (texto) => {
    expect(esPrevisible(texto)).toBe(true);
  });
  it('deberia aceptar una frase sin patrones', () => {
    expect(esPrevisible('Mi-Gato#Come7Atunes')).toBe(false);
  });
});
