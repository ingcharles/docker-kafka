import { AVISO_SIN_CLIENTES, AVISO_SIN_ITEMS } from './busqueda';

describe('avisos de busqueda', () => {
  it('deberia decir que hacer cuando no se encuentra nada', () => {
    expect(AVISO_SIN_CLIENTES).toContain('escribir sus datos');
    expect(AVISO_SIN_ITEMS).toContain('línea manual');
  });
});
