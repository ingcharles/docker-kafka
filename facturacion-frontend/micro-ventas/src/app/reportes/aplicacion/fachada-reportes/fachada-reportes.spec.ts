import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ERROR_FECHAS } from '../../dominio/reporte/reporte';
import { CatalogoAgrupacionesEnMemoria, CatalogoTiposComprobanteEnMemoria, ReportesEnMemoria, SedesEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { CATALOGO_AGRUPACIONES, CATALOGO_TIPOS_COMPROBANTE, LECTURA_REPORTES, LECTURA_SEDES, SHELL } from '../puertos';
import { FachadaReportes } from './fachada-reportes';

const FILAS = [{ periodo: '2026-12-01', cantidad: 3 }, { periodo: '2026-12-02', cantidad: 1 }];
const TIPOS = [{ valor: 'FACTURA', texto: 'Factura' }, { valor: 'NOTA_CREDITO', texto: 'Nota de crédito' }];

const MATRIZ = { id: 'e1', codigo: '001', direccion: 'Av. Amazonas' };
const SUCURSAL = { id: 'e2', codigo: '002', direccion: 'Cumbayá' };
const CAJA = { id: 'p1', codigo: '001', descripcion: 'Caja 1' };

function crear(total: number | null = null) {
  const lectura = new ReportesEnMemoria(FILAS, total);
  const shell = new ShellEnMemoria();
  const sedes = new SedesEnMemoria([MATRIZ, SUCURSAL], { e1: [CAJA] });
  TestBed.configureTestingModule({
    providers: [FachadaReportes, { provide: LECTURA_REPORTES, useValue: lectura }, { provide: SHELL, useValue: shell }, { provide: LECTURA_SEDES, useValue: sedes }, { provide: CATALOGO_AGRUPACIONES, useValue: new CatalogoAgrupacionesEnMemoria() }, { provide: CATALOGO_TIPOS_COMPROBANTE, useValue: new CatalogoTiposComprobanteEnMemoria(TIPOS) }],
  });
  return { fachada: TestBed.inject(FachadaReportes), lectura, shell, sedes };
}

describe('FachadaReportes', () => {
  it('deberia cargar los establecimientos y los puntos del establecimiento elegido', async () => {
    const { fachada, sedes } = crear();
    await fachada.cargarSedes();
    expect(fachada.establecimientos()).toEqual([MATRIZ, SUCURSAL]);
    await fachada.elegirEstablecimiento('001');
    expect(fachada.puntos()).toEqual([CAJA]);
    expect(sedes.puntosPedidos).toEqual(['e1']);
  });

  it('deberia vaciar los puntos al quitar el establecimiento o elegir uno desconocido', async () => {
    const { fachada, sedes } = crear();
    await fachada.cargarSedes();
    await fachada.elegirEstablecimiento('001');
    await fachada.elegirEstablecimiento('');
    expect(fachada.puntos()).toEqual([]);
    await fachada.elegirEstablecimiento('999');
    expect(fachada.puntos()).toEqual([]);
    expect(sedes.puntosPedidos).toEqual(['e1']);
  });

  it('deberia avisar si no se pueden leer los establecimientos ni los puntos', async () => {
    const { fachada, sedes } = crear();
    await fachada.cargarSedes();
    sedes.falla = new Error('sin conexión');
    await fachada.elegirEstablecimiento('001');
    expect(fachada.errorSedes()).toBeDefined();
    fachada.errorSedes.set(undefined);
    await fachada.cargarSedes();
    expect(fachada.errorSedes()).toBeDefined();
  });

  it('deberia abrir sin llamar a la API', () => {
    const { fachada, lectura } = crear();
    expect(fachada.consultado()).toBe(false);
    expect(lectura.consultas).toHaveLength(0);
  });

  it('deberia consultar el reporte elegido con los filtros y mostrar sus filas', async () => {
    const { fachada, lectura } = crear();
    fachada.elegir('ventas-netas');
    const filtros = { ...fachada.listado.filtros(), desde: '2026-12-01', hasta: '2026-12-31', agrupar: 'MES' as const };
    expect(await fachada.consultar(filtros)).toBe(true);
    expect(lectura.consultas).toHaveLength(1);
    expect(lectura.consultas[0]).toMatchObject({ reporte: 'ventas-netas', filtros: { agrupar: 'MES' }, consulta: { page: 0 } });
    expect(fachada.consultado()).toBe(true);
    expect(fachada.listado.items()).toEqual(FILAS);
  });

  it('deberia traer el valor total solo en el reporte que lo tiene', async () => {
    const { fachada } = crear(1250.5);
    fachada.elegir('valoracion');
    expect(await fachada.consultar(fachada.listado.filtros())).toBe(true);
    expect(fachada.total()).toBe(1250.5);
    fachada.elegir('ventas-netas');
    expect(fachada.total()).toBeNull();
    await fachada.consultar({ ...fachada.listado.filtros(), desde: '2026-12-01', hasta: '2026-12-31' });
    expect(fachada.total()).toBeNull();
  });

  it('deberia avisar si falla la lectura del total', async () => {
    const { fachada, lectura } = crear(1);
    vi.spyOn(lectura, 'obtenerTotal').mockRejectedValueOnce(new Error('sin servicio'));
    fachada.elegir('valoracion');
    expect(await fachada.consultar(fachada.listado.filtros())).toBe(false);
    expect(fachada.errorFiltros()).toBeDefined();
    expect(fachada.total()).toBeNull();
  });

  it('deberia rechazar los filtros invalidos sin llamar a la API', async () => {
    const { fachada, lectura } = crear();
    expect(await fachada.consultar({ ...fachada.listado.filtros(), desde: '' })).toBe(false);
    expect(fachada.errorFiltros()).toBe(ERROR_FECHAS);
    expect(lectura.consultas).toHaveLength(0);
    expect(fachada.consultado()).toBe(false);
  });

  it('deberia limpiar la tabla y los errores al cambiar de reporte', async () => {
    const { fachada } = crear();
    await fachada.consultar(fachada.listado.filtros());
    fachada.elegir('impuestos');
    expect(fachada.definicion().id).toBe('impuestos');
    expect(fachada.consultado()).toBe(false);
    expect(fachada.errorFiltros()).toBeUndefined();
  });

  it('deberia ignorar un reporte que no existe', () => {
    const { fachada } = crear();
    fachada.elegir('inexistente');
    expect(fachada.definicion().id).toBe('ventas');
  });

  it('deberia ofrecer los tipos de comprobante que trae el catalogo de la base', async () => {
    const { fachada } = crear();
    await fachada.tiposComprobante.cargar();
    expect(fachada.tiposComprobante.opciones()).toEqual(TIPOS);
    expect(fachada.tiposComprobante.obtenerTexto('NOTA_CREDITO')).toBe('Nota de crédito');
  });

  it('deberia poner las migas del shell', () => {
    const { fachada, shell } = crear();
    fachada.mostrarMigas(null);
    fachada.mostrarMigas('Ventas');
    expect(shell.migas).toEqual([[], [{ label: 'Ventas' }]]);
  });
});
