import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ERROR_FECHAS } from '../../dominio/reporte/reporte';
import { CatalogoTiposComprobanteEnMemoria, ReportesEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { CATALOGO_TIPOS_COMPROBANTE, LECTURA_REPORTES, SHELL } from '../puertos';
import { FachadaReportes } from './fachada-reportes';

const FILAS = [{ periodo: '2026-12-01', cantidad: 3 }, { periodo: '2026-12-02', cantidad: 1 }];
const TIPOS = [{ valor: 'FACTURA', texto: 'Factura' }, { valor: 'NOTA_CREDITO', texto: 'Nota de crédito' }];

function crear() {
  const lectura = new ReportesEnMemoria(FILAS);
  const shell = new ShellEnMemoria();
  TestBed.configureTestingModule({
    providers: [FachadaReportes, { provide: LECTURA_REPORTES, useValue: lectura }, { provide: SHELL, useValue: shell }, { provide: CATALOGO_TIPOS_COMPROBANTE, useValue: new CatalogoTiposComprobanteEnMemoria(TIPOS) }],
  });
  return { fachada: TestBed.inject(FachadaReportes), lectura, shell };
}

describe('FachadaReportes', () => {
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
