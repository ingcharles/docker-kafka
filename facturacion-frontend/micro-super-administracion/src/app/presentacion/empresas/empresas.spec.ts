import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { beforeAll, describe, expect, it } from 'vitest';
import { RepositorioCatalogosSriEnMemoria, RepositorioEmpresasEnMemoria, ShellEnMemoria } from '../../aplicacion/dobles-en-memoria';
import { FachadaEmpresas } from '../../aplicacion/fachada-empresas/fachada-empresas';
import { REPOSITORIO_CATALOGOS_SRI, REPOSITORIO_EMPRESAS, SHELL } from '../../aplicacion/puertos';
import { Empresas } from './empresas';

/** jsdom no implementa el `<dialog>` nativo. */
function completarDialogo(): void {
  HTMLDialogElement.prototype.showModal ??= function abrir(this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function cerrar(this: HTMLDialogElement) { this.open = false; };
}

async function estabilizar(fixture: ComponentFixture<Empresas>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('Empresas', () => {
  beforeAll(completarDialogo);

  it('deberia abrir el alta con el ambiente que marca el catalogo', async () => {
    const catalogos = new RepositorioCatalogosSriEnMemoria();
    catalogos.agregarCatalogo('ambiente', [], [
      { codigo: '2', descripcion: 'Producción', activo: true },
      { codigo: '1', descripcion: 'Pruebas', activo: true, predeterminado: true },
    ]);
    TestBed.configureTestingModule({
      providers: [
        FachadaEmpresas,
        { provide: REPOSITORIO_EMPRESAS, useValue: new RepositorioEmpresasEnMemoria() },
        { provide: REPOSITORIO_CATALOGOS_SRI, useValue: catalogos },
        { provide: SHELL, useValue: new ShellEnMemoria(['super-administracion:*']) },
      ],
    });
    const fixture = TestBed.createComponent(Empresas);
    await estabilizar(fixture);
    await estabilizar(fixture);
    const pantalla = fixture.nativeElement as HTMLElement;

    pantalla.querySelector<HTMLButtonElement>('button[id$="empresas-agregar"]')!.click();
    await estabilizar(fixture);

    const combo = pantalla.querySelector<HTMLSelectElement>('select[id$="empresas-ambiente"]')!;
    expect(combo.selectedOptions[0]?.textContent?.trim()).toBe('Pruebas');
  });
});
