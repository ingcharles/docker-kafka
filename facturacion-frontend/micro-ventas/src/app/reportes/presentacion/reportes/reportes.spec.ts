import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { CatalogoAgrupacionesEnMemoria, CatalogoTiposComprobanteEnMemoria, ReportesEnMemoria, SedesEnMemoria, ShellEnMemoria } from '../../aplicacion/dobles-en-memoria';
import { FachadaReportes } from '../../aplicacion/fachada-reportes/fachada-reportes';
import { CATALOGO_AGRUPACIONES, CATALOGO_TIPOS_COMPROBANTE, LECTURA_REPORTES, LECTURA_SEDES, SHELL } from '../../aplicacion/puertos';
import { Reportes } from './reportes';

const TIPOS = [{ valor: 'FACTURA', texto: 'Factura' }, { valor: 'NOTA_CREDITO', texto: 'Nota de crédito', predeterminado: true }];

async function estabilizar(fixture: ComponentFixture<Reportes>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('Reportes', () => {
  it('deberia abrir con el tipo de comprobante que marca el catalogo', async () => {
    TestBed.configureTestingModule({
      providers: [
        FachadaReportes,
        { provide: LECTURA_REPORTES, useValue: new ReportesEnMemoria([], null) },
        { provide: LECTURA_SEDES, useValue: new SedesEnMemoria([], {}) },
        { provide: CATALOGO_AGRUPACIONES, useValue: new CatalogoAgrupacionesEnMemoria() },
        { provide: CATALOGO_TIPOS_COMPROBANTE, useValue: new CatalogoTiposComprobanteEnMemoria(TIPOS) },
        { provide: SHELL, useValue: new ShellEnMemoria() },
      ],
    });
    const fixture = TestBed.createComponent(Reportes);
    fixture.componentRef.setInput('reporte', 'ventas');
    await estabilizar(fixture);
    await estabilizar(fixture);

    const combo = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>('select[id$="reportes-tipo"]')!;
    expect(combo.selectedOptions[0]?.textContent?.trim()).toBe('Nota de crédito');
  });
});
