import { TestBed } from '@angular/core/testing';
import { ERROR_MOTIVO } from '../../dominio/kardex/kardex';
import { KardexEnMemoria, ShellEnMemoria, crearItem } from '../dobles-en-memoria';
import { ESCRITURA_KARDEX, LECTURA_KARDEX, SHELL } from '../puertos';
import { AVISO_AJUSTE, AVISO_ENTRADA, ERROR_SIN_KARDEX, FachadaKardex } from './fachada-kardex';

function crear() {
  const kardex = new KardexEnMemoria();
  TestBed.configureTestingModule({
    providers: [
      FachadaKardex,
      { provide: LECTURA_KARDEX, useValue: kardex },
      { provide: ESCRITURA_KARDEX, useValue: kardex },
      { provide: SHELL, useValue: new ShellEnMemoria(['inventario:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaKardex), kardex };
}

describe('FachadaKardex', () => {
  it('deberia abrir el kardex solo de un producto', async () => {
    const { fachada } = crear();
    expect(await fachada.elegir(crearItem('s', { tipo: 'SERVICIO' }))).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_SIN_KARDEX);
    expect(fachada.itemElegido()).toBeNull();

    expect(await fachada.elegir(crearItem('p'))).toBe(true);
    expect(fachada.itemElegido()?.id).toBe('p');
    fachada.cerrar();
    expect(fachada.itemElegido()).toBeNull();
  });

  it('deberia registrar una entrada y un ajuste y volver a leer los movimientos', async () => {
    const { fachada, kardex } = crear();
    await fachada.elegir(crearItem('p'));

    expect(await fachada.registrarEntrada({ cantidad: 10, costoUnitario: 2, referenciaDocumento: 'FAC-1', motivo: '' })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_ENTRADA);
    expect(await fachada.registrarAjuste({ cantidad: 1, positivo: false, motivo: 'Merma' })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_AJUSTE);

    expect(kardex.entradas).toHaveLength(1);
    expect(kardex.ajustes).toHaveLength(1);
    expect(fachada.movimientos.items().map((m) => m.tipoMovimiento)).toEqual(['ENTRADA', 'AJUSTE_NEGATIVO']);

    await fachada.filtrar({ tipoMovimiento: 'ENTRADA' });
    expect(fachada.movimientos.items()).toHaveLength(1);
  });

  it('deberia validar sin llamar a la API', async () => {
    const { fachada, kardex } = crear();
    expect(await fachada.registrarEntrada({ cantidad: 1, costoUnitario: 1, referenciaDocumento: '', motivo: '' })).toBe(false);
    await fachada.elegir(crearItem('p'));
    expect(await fachada.registrarAjuste({ cantidad: 1, positivo: true, motivo: '' })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_MOTIVO);
    expect(kardex.ajustes).toEqual([]);
  });
});
