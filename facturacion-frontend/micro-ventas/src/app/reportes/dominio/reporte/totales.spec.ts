import { sumaColumna, sumarColumna } from './totales';

describe('totales de reporte', () => {
  it('deberia sumar dinero sin arrastrar errores de decimales', () => {
    const total = sumarColumna([{ valor: 0.1 }, { valor: 0.2 }, { valor: null }], { titulo: 'Valor', campo: 'valor', formato: 'cantidad' });

    expect(total).toBe('0.3');
  });

  it('deberia dejar sin total el texto y las columnas excluidas', () => {
    expect(sumaColumna({ titulo: 'Código', campo: 'codigo', formato: 'texto' })).toBe(false);
    expect(sumaColumna({ titulo: 'Costo', campo: 'costo', formato: 'dinero', sinTotal: true })).toBe(false);
    expect(sumaColumna({ titulo: 'Valor', campo: 'valor', formato: 'dinero' })).toBe(true);
  });
});
