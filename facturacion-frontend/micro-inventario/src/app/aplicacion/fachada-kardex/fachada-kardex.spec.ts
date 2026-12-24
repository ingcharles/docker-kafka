import { TestBed } from '@angular/core/testing';
import { ERROR_MOTIVO } from '../../dominio/kardex/kardex';
import type { ExistenciaBodega } from '../../dominio/bodega/interfaces/existencia-bodega';
import { ERROR_MISMA_BODEGA } from '../../dominio/kardex/kardex';
import { BodegasEnMemoria, CatalogoTiposMovimientoEnMemoria, KardexEnMemoria, ShellEnMemoria, crearBodega, crearItem } from '../dobles-en-memoria';
import { CATALOGO_TIPOS_MOVIMIENTO, ESCRITURA_KARDEX, LECTURA_BODEGAS, LECTURA_KARDEX, SHELL } from '../puertos';
import { AVISO_AJUSTE, AVISO_ENTRADA, AVISO_TRASPASO, ERROR_SIN_KARDEX, FachadaKardex } from './fachada-kardex';

const EXISTENCIA: ExistenciaBodega = {
  bodegaId: 'b-1', bodegaCodigo: 'b-1', bodegaNombre: 'Bodega b-1', bodegaPrincipal: true, cantidadDisponible: 5, cantidadReservada: 0,
};

function crear() {
  const kardex = new KardexEnMemoria();
  const bodegas = new BodegasEnMemoria([crearBodega('b-1', { esPrincipal: true }), crearBodega('b-2')], { p: [EXISTENCIA] });
  TestBed.configureTestingModule({
    providers: [
      FachadaKardex,
      { provide: LECTURA_BODEGAS, useValue: bodegas },
      { provide: LECTURA_KARDEX, useValue: kardex },
      { provide: ESCRITURA_KARDEX, useValue: kardex },
      { provide: SHELL, useValue: new ShellEnMemoria(['inventario:*']) },
      { provide: CATALOGO_TIPOS_MOVIMIENTO, useValue: new CatalogoTiposMovimientoEnMemoria() },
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

    expect(await fachada.registrarEntrada({ bodegaId: '', cantidad: 10, costoUnitario: 2, referenciaDocumento: 'FAC-1', motivo: '' })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_ENTRADA);
    expect(await fachada.registrarAjuste({ bodegaId: '', cantidad: 1, positivo: false, motivo: 'Merma' })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_AJUSTE);

    expect(kardex.entradas).toHaveLength(1);
    expect(kardex.ajustes).toHaveLength(1);
    expect(fachada.movimientos.items().map((m) => m.tipoMovimiento)).toEqual(['ENTRADA', 'AJUSTE_NEGATIVO']);

    await fachada.filtrar({ tipoMovimiento: 'ENTRADA' });
    expect(fachada.movimientos.items()).toHaveLength(1);
  });

  it('deberia validar sin llamar a la API', async () => {
    const { fachada, kardex } = crear();
    expect(await fachada.registrarEntrada({ bodegaId: '', cantidad: 1, costoUnitario: 1, referenciaDocumento: '', motivo: '' })).toBe(false);
    await fachada.elegir(crearItem('p'));
    expect(await fachada.registrarAjuste({ bodegaId: '', cantidad: 1, positivo: true, motivo: '' })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_MOTIVO);
    expect(kardex.ajustes).toEqual([]);
  });

  it('deberia cargar las bodegas y lo que el producto tiene en cada una al abrir el kardex', async () => {
    const { fachada } = crear();
    await fachada.elegir(crearItem('p'));
    expect(fachada.bodegas().map((bodega) => bodega.id)).toEqual(['b-1', 'b-2']);
    expect(fachada.existencias()).toEqual([EXISTENCIA]);
    fachada.cerrar();
    expect(fachada.existencias()).toEqual([]);
  });

  it('deberia registrar un traspaso entre bodegas y volver a leer los movimientos', async () => {
    const { fachada, kardex } = crear();
    await fachada.elegir(crearItem('p'));

    expect(await fachada.registrarTraspaso({ bodegaOrigenId: 'b-1', bodegaDestinoId: 'b-2', cantidad: 2, motivo: '' })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_TRASPASO);
    expect(kardex.traspasos).toHaveLength(1);
    expect(fachada.movimientos.items().map((m) => m.tipoMovimiento)).toEqual(['TRASPASO_SALIDA', 'TRASPASO_ENTRADA']);
  });

  it('deberia filtrar los movimientos por bodega', async () => {
    const { fachada } = crear();
    await fachada.elegir(crearItem('p'));
    await fachada.registrarTraspaso({ bodegaOrigenId: 'b-1', bodegaDestinoId: 'b-2', cantidad: 2, motivo: '' });

    await fachada.filtrar({ bodegaId: 'b-2' });
    expect(fachada.movimientos.items().map((m) => m.tipoMovimiento)).toEqual(['TRASPASO_ENTRADA']);
  });

  it('no deberia traspasar a la misma bodega ni llamar a la API', async () => {
    const { fachada, kardex } = crear();
    await fachada.elegir(crearItem('p'));

    expect(await fachada.registrarTraspaso({ bodegaOrigenId: 'b-1', bodegaDestinoId: 'b-1', cantidad: 2, motivo: '' })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_MISMA_BODEGA);
    expect(kardex.traspasos).toEqual([]);
  });
});
