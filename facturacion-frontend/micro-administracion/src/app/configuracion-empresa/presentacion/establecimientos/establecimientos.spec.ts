import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { ElementoCatalogo } from '@facturacion-frontend/comun';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';
import { CatalogoTiposEstablecimientoEnMemoria, RepositorioEmpresaEnMemoria, RepositorioEstablecimientosEnMemoria, ShellEnMemoria } from '../../aplicacion/dobles-en-memoria';
import { EmpresaActiva } from '../../aplicacion/empresa-activa/empresa-activa';
import { FachadaEstablecimientos } from '../../aplicacion/fachada-establecimientos/fachada-establecimientos';
import { CATALOGO_TIPOS_ESTABLECIMIENTO, REPOSITORIO_EMPRESA, REPOSITORIO_ESTABLECIMIENTOS, SHELL } from '../../aplicacion/puertos';
import { Establecimientos } from './establecimientos';

const EMPRESA = { id: 'emp-1', ruc: '1710034065001' } as Empresa;
const MATRIZ: ElementoCatalogo = { valor: 'MATRIZ', texto: 'Matriz' };
const SUCURSAL: ElementoCatalogo = { valor: 'SUCURSAL', texto: 'Sucursal' };

/** jsdom no implementa el `<dialog>` nativo. */
function completarDialogo(): void {
  HTMLDialogElement.prototype.showModal ??= function abrir(this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function cerrar(this: HTMLDialogElement) { this.open = false; };
}

async function estabilizar(fixture: ComponentFixture<Establecimientos>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('Establecimientos', () => {
  beforeAll(completarDialogo);

  it('deberia abrir el alta con el tipo de establecimiento que marca el catalogo', async () => {
    TestBed.configureTestingModule({
      providers: [
        FachadaEstablecimientos,
        EmpresaActiva,
        { provide: REPOSITORIO_EMPRESA, useValue: new RepositorioEmpresaEnMemoria(EMPRESA) },
        { provide: REPOSITORIO_ESTABLECIMIENTOS, useValue: new RepositorioEstablecimientosEnMemoria([], {}) },
        { provide: CATALOGO_TIPOS_ESTABLECIMIENTO, useValue: new CatalogoTiposEstablecimientoEnMemoria([SUCURSAL, { ...MATRIZ, predeterminado: true }]) },
        { provide: SHELL, useValue: new ShellEnMemoria(['configuracion-empresa:*']) },
      ],
    });
    const fixture = TestBed.createComponent(Establecimientos);
    await estabilizar(fixture);
    await estabilizar(fixture);
    const pantalla = fixture.nativeElement as HTMLElement;

    pantalla.querySelector<HTMLButtonElement>('button[id$="establecimientos-nuevo"]')!.click();
    await estabilizar(fixture);

    const combo = pantalla.querySelector<HTMLSelectElement>('select[id$="establecimiento-tipo"]')!;
    expect(combo.selectedOptions[0]?.textContent?.trim()).toBe('Matriz');
  });
});
