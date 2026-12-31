import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  BodegasEnMemoria, CatalogoTiposItemEnMemoria, CatalogoTiposMovimientoEnMemoria, CatalogoUnidadesMedidaEnMemoria, CategoriasEnMemoria, EmpresaActivaEnMemoria, ItemsEnMemoria, KardexEnMemoria,
  ShellEnMemoria, TarifasEnMemoria,
} from '../../aplicacion/dobles-en-memoria';
import { FachadaItems } from '../../aplicacion/fachada-items/fachada-items';
import { FachadaKardex } from '../../aplicacion/fachada-kardex/fachada-kardex';
import {
  CATALOGO_TARIFAS, CATALOGO_TIPOS_ITEM, CATALOGO_TIPOS_MOVIMIENTO, CATALOGO_UNIDADES_MEDIDA, EMPRESA_ACTIVA, ESCRITURA_ITEMS, ESCRITURA_KARDEX, LECTURA_BODEGAS, LECTURA_CATEGORIAS,
  LECTURA_ITEMS, LECTURA_KARDEX, SHELL,
} from '../../aplicacion/puertos';
import { Items } from './items';

const TARIFAS = [
  { impuestoCodigo: '2', codigoPorcentaje: '0', descripcion: 'IVA 0%', tarifa: 0 },
  { impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: 'IVA 15%', tarifa: 15, predeterminado: true },
];
const UNIDADES = [{ valor: 'UNIDAD', texto: 'Unidad' }, { valor: 'HORA', texto: 'Hora', predeterminado: true }];
const TIPOS = [{ valor: 'PRODUCTO', texto: 'Producto' }, { valor: 'SERVICIO', texto: 'Servicio', predeterminado: true }];

/** jsdom no implementa el `<dialog>` nativo. */
function completarDialogo(): void {
  HTMLDialogElement.prototype.showModal ??= function abrir(this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function cerrar(this: HTMLDialogElement) { this.open = false; };
}

async function estabilizar(fixture: ComponentFixture<Items>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function leerElegido(pantalla: HTMLElement, id: string): string | undefined {
  return pantalla.querySelector<HTMLSelectElement>(`select[id$="${id}"]`)!.selectedOptions[0]?.textContent?.trim();
}

describe('Items', () => {
  beforeAll(completarDialogo);

  it('deberia abrir el alta con el tipo, la unidad y el iva que marcan los catalogos', async () => {
    const items = new ItemsEnMemoria([]);
    const kardex = new KardexEnMemoria();
    TestBed.configureTestingModule({
      providers: [
        FachadaItems,
        FachadaKardex,
        { provide: LECTURA_ITEMS, useValue: items },
        { provide: ESCRITURA_ITEMS, useValue: items },
        { provide: LECTURA_KARDEX, useValue: kardex },
        { provide: ESCRITURA_KARDEX, useValue: kardex },
        { provide: LECTURA_BODEGAS, useValue: new BodegasEnMemoria([]) },
        { provide: LECTURA_CATEGORIAS, useValue: new CategoriasEnMemoria([]) },
        { provide: CATALOGO_TARIFAS, useValue: new TarifasEnMemoria(TARIFAS) },
        { provide: CATALOGO_UNIDADES_MEDIDA, useValue: new CatalogoUnidadesMedidaEnMemoria(UNIDADES) },
        { provide: CATALOGO_TIPOS_ITEM, useValue: new CatalogoTiposItemEnMemoria(TIPOS) },
        { provide: CATALOGO_TIPOS_MOVIMIENTO, useValue: new CatalogoTiposMovimientoEnMemoria() },
        { provide: EMPRESA_ACTIVA, useValue: new EmpresaActivaEnMemoria('1722039953001') },
        { provide: SHELL, useValue: new ShellEnMemoria(['inventario:*']) },
      ],
    });
    const fixture = TestBed.createComponent(Items);
    await estabilizar(fixture);
    await estabilizar(fixture);
    const pantalla = fixture.nativeElement as HTMLElement;

    pantalla.querySelector<HTMLButtonElement>('button[id$="items-nuevo"]')!.click();
    await estabilizar(fixture);

    expect(leerElegido(pantalla, 'item-tipo')).toBe('Servicio');
    expect(leerElegido(pantalla, 'item-unidad')).toBe('Hora');
    expect(leerElegido(pantalla, 'item-iva')).toContain('IVA 15%');
  });
});
