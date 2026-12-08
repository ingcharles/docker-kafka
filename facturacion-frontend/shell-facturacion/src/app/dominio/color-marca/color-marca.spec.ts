import { calcularContraste, derivarPaleta } from './color-marca';

const CONTRASTE_AA_TEXTO_GRANDE = 3;

describe('derivarPaleta', () => {
  it('deberia rechazar lo que no es un color de seis digitos', () => {
    expect(derivarPaleta('rojo')).toBeNull();
    expect(derivarPaleta('#fff')).toBeNull();
  });

  it('deberia aceptar el color con o sin numeral', () => {
    expect(derivarPaleta('1d3f9b')?.claro.marca).toBe('#1d3f9b');
    expect(derivarPaleta(' #1D3F9B ')?.claro.marca).toBe('#1d3f9b');
  });

  it('deberia poner texto blanco sobre un color oscuro y negro sobre uno claro', () => {
    expect(derivarPaleta('#1d3f9b')?.claro.contraste).toBe('#ffffff');
    expect(derivarPaleta('#e9a800')?.claro.contraste).toBe('#000000');
  });

  it('deberia mantener legible el texto sobre la marca en ambos temas', () => {
    for (const color of ['#d92626', '#1d3f9b', '#e9a800', '#00a86b']) {
      const paleta = derivarPaleta(color)!;
      expect(calcularContraste(paleta.claro.marca, paleta.claro.contraste)).toBeGreaterThanOrEqual(CONTRASTE_AA_TEXTO_GRANDE);
      expect(calcularContraste(paleta.oscuro.marca, paleta.oscuro.contraste)).toBeGreaterThanOrEqual(CONTRASTE_AA_TEXTO_GRANDE);
    }
  });

  it('deberia aclarar el fondo suave del tema claro', () => {
    const paleta = derivarPaleta('#d92626')!;
    expect(calcularContraste(paleta.claro.suave, '#ffffff')).toBeLessThan(1.3);
  });
});

describe('calcularContraste', () => {
  it('deberia dar 21 entre blanco y negro sin importar el orden', () => {
    expect(calcularContraste('#000000', '#ffffff')).toBeCloseTo(21);
    expect(calcularContraste('#ffffff', '#000000')).toBeCloseTo(21);
  });
});
