import { aplicarTamano, describirTamano, iniciarTamano, obtenerSiguienteTamano, obtenerTamanoActual } from './tamano';

describe('tamano', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-tamano');
  });

  it('deberia usar el tamaño normal si no hay nada guardado', () => {
    expect(obtenerTamanoActual()).toBe('normal');
  });

  it('deberia recordar el tamaño elegido y marcarlo en la raiz', () => {
    aplicarTamano('pequeno');
    expect(document.documentElement.getAttribute('data-tamano')).toBe('pequeno');
    expect(obtenerTamanoActual()).toBe('pequeno');
  });

  it('deberia ignorar un valor guardado que no existe', () => {
    localStorage.setItem('mfe-tamano', 'gigante');
    expect(obtenerTamanoActual()).toBe('normal');
  });

  it('deberia recorrer normal, mediano, pequeno y volver a normal', () => {
    expect(obtenerSiguienteTamano('normal')).toBe('mediano');
    expect(obtenerSiguienteTamano('mediano')).toBe('pequeno');
    expect(obtenerSiguienteTamano('pequeno')).toBe('normal');
  });

  it('deberia aplicar el guardado al iniciar sin volver a guardarlo', () => {
    localStorage.setItem('mfe-tamano', 'mediano');
    iniciarTamano();
    expect(document.documentElement.getAttribute('data-tamano')).toBe('mediano');
  });

  it('deberia describir cada tamaño para el usuario', () => {
    expect(describirTamano('pequeno')).toBe('Fuente pequeña');
  });
});
