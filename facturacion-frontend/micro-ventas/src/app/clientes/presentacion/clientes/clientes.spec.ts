import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { TIPO_CEDULA, TIPO_RUC, type ElementoCatalogo } from '@facturacion-frontend/comun';
import { beforeAll, describe, expect, it } from 'vitest';
import { CatalogoTiposIdentificacionEnMemoria, ClientesEnMemoria, ShellEnMemoria } from '../../aplicacion/dobles-en-memoria';
import { FachadaClientes } from '../../aplicacion/fachada-clientes/fachada-clientes';
import { CATALOGO_TIPOS_IDENTIFICACION, ESCRITURA_CLIENTES, LECTURA_CLIENTES, SHELL } from '../../aplicacion/puertos';
import { Clientes } from './clientes';

const RUC: ElementoCatalogo = { valor: TIPO_RUC, texto: 'RUC' };
const CEDULA: ElementoCatalogo = { valor: TIPO_CEDULA, texto: 'Cédula' };

/** jsdom no implementa el `<dialog>` nativo. */
function completarDialogo(): void {
  HTMLDialogElement.prototype.showModal ??= function abrir(this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function cerrar(this: HTMLDialogElement) { this.open = false; };
}

async function estabilizar(fixture: ComponentFixture<Clientes>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

/** Abre el alta de un cliente y devuelve el tipo de identificación que trae elegido. */
async function abrirAlta(tipos: readonly ElementoCatalogo[]): Promise<string | undefined> {
  const clientes = new ClientesEnMemoria();
  TestBed.configureTestingModule({
    providers: [
      FachadaClientes,
      { provide: LECTURA_CLIENTES, useValue: clientes },
      { provide: ESCRITURA_CLIENTES, useValue: clientes },
      { provide: SHELL, useValue: new ShellEnMemoria(['clientes:*']) },
      { provide: CATALOGO_TIPOS_IDENTIFICACION, useValue: new CatalogoTiposIdentificacionEnMemoria(tipos) },
    ],
  });
  const fixture = TestBed.createComponent(Clientes);
  await estabilizar(fixture);
  const pantalla = fixture.nativeElement as HTMLElement;
  pantalla.querySelector<HTMLButtonElement>('button[id$="clientes-nuevo"]')!.click();
  await estabilizar(fixture);
  return pantalla.querySelector<HTMLSelectElement>('select[id$="cliente-tipo"]')!.selectedOptions[0]?.textContent?.trim();
}

describe('Clientes', () => {
  beforeAll(completarDialogo);

  it('deberia traer elegido el tipo de identificacion que marca el catalogo', async () => {
    expect(await abrirAlta([{ ...RUC, predeterminado: true }, CEDULA])).toBe('RUC');
  });

  it('deberia traer la cedula si el catalogo no marca ninguno', async () => {
    expect(await abrirAlta([RUC, CEDULA])).toBe('Cédula');
  });
});
