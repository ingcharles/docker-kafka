import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { beforeAll, describe, expect, it } from 'vitest';
import { RepositorioCatalogosSriEnMemoria, RepositorioEmpresasEnMemoria, RepositorioSuscripcionesEnMemoria, ShellEnMemoria } from '../../aplicacion/dobles-en-memoria';
import { FachadaSuscripciones } from '../../aplicacion/fachada-suscripciones/fachada-suscripciones';
import { AVISO_EMPRESA_QUE_FACTURA } from '../../dominio/suscripciones/suscripciones';
import type { EmisorPlanes } from '../../dominio/suscripciones/interfaces/emisor-planes';
import { REPOSITORIO_CATALOGOS_SRI, REPOSITORIO_EMPRESAS, REPOSITORIO_SUSCRIPCIONES, SHELL } from '../../aplicacion/puertos';
import { Suscripciones } from './suscripciones';

const RUC = '1790012345001';

/** jsdom no implementa el `<dialog>` nativo. */
function completarDialogo(): void {
  HTMLDialogElement.prototype.showModal ??= function abrir(this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function cerrar(this: HTMLDialogElement) { this.open = false; };
}

async function estabilizar(fixture: ComponentFixture<Suscripciones>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

/** `cantidad` empresas; la primera es la de las pruebas. */
async function registrarEmpresas(cantidad: number): Promise<RepositorioEmpresasEnMemoria> {
  const empresas = new RepositorioEmpresasEnMemoria();
  for (let numero = 0; numero < cantidad; numero++) {
    await empresas.crear({
      ruc: numero === 0 ? RUC : `17900000${String(numero).padStart(2, '0')}001`, razonSocial: numero === 0 ? 'Cliente' : `Empresa ${numero}`,
      nombreComercial: '', direccionMatriz: 'Quito', obligadoContabilidad: false, ambiente: '1',
    });
  }
  return empresas;
}

async function crear(repositorio = new RepositorioSuscripcionesEnMemoria(), empresas = new RepositorioEmpresasEnMemoria()) {
  TestBed.configureTestingModule({
    providers: [
      FachadaSuscripciones,
      { provide: REPOSITORIO_SUSCRIPCIONES, useValue: repositorio },
      { provide: REPOSITORIO_EMPRESAS, useValue: empresas },
      { provide: REPOSITORIO_CATALOGOS_SRI, useValue: new RepositorioCatalogosSriEnMemoria() },
      { provide: SHELL, useValue: new ShellEnMemoria(['super-administracion:*']) },
    ],
  });
  const fixture = TestBed.createComponent(Suscripciones);
  await estabilizar(fixture);
  return { fixture, pantalla: fixture.nativeElement as HTMLElement };
}

/** Abre un selector por páginas y devuelve sus opciones. */
async function abrirSelector(fixture: ComponentFixture<Suscripciones>, pantalla: HTMLElement, id: string): Promise<HTMLElement[]> {
  pantalla.querySelector<HTMLButtonElement>(`#sel-${id}`)!.click();
  await estabilizar(fixture);
  return [...pantalla.querySelectorAll<HTMLElement>(`#sel-${id}-lista li`)];
}

function pulsar(pantalla: HTMLElement, id: string): void {
  const boton = pantalla.querySelector<HTMLButtonElement>(`button[id$="${id}"]`);
  if (!boton) throw new Error(`No está el botón ${id}`);
  boton.click();
}

function leerOpciones(pantalla: HTMLElement, id: string): string[] {
  return [...pantalla.querySelectorAll<HTMLOptionElement>(`select[id$="${id}"] option`)]
    .filter((opcion) => !opcion.hidden)
    .map((opcion) => opcion.textContent?.trim() ?? '');
}

describe('Suscripciones', () => {
  beforeAll(completarDialogo);

  it('deberia ofrecer toda la empresa y sus establecimientos al elegirla', async () => {
    const repositorio = new RepositorioSuscripcionesEnMemoria();
    repositorio.establecimientos[RUC] = ['001', '002'];
    const { fixture, pantalla } = await crear(repositorio, await registrarEmpresas(1));
    pulsar(pantalla, 'suscripciones-agregar');
    await estabilizar(fixture);

    (await abrirSelector(fixture, pantalla, 'suscripciones-empresa'))[0].click();
    await estabilizar(fixture);

    expect(leerOpciones(pantalla, 'suscripciones-establecimiento')).toEqual(['Toda la empresa', '001', '002']);
  });

  it('deberia avisar al elegir a la empresa que factura los planes y dejar continuar', async () => {
    const repositorio = new RepositorioSuscripcionesEnMemoria();
    await repositorio.guardarEmisor({ ruc: RUC } as EmisorPlanes);
    const { fixture, pantalla } = await crear(repositorio, await registrarEmpresas(2));
    pulsar(pantalla, 'suscripciones-agregar');
    await estabilizar(fixture);
    const aviso = () => pantalla.querySelector('.alerta-advertencia')?.textContent ?? '';

    (await abrirSelector(fixture, pantalla, 'suscripciones-empresa'))[1].click();
    await estabilizar(fixture);
    expect(aviso()).toBe('');

    (await abrirSelector(fixture, pantalla, 'suscripciones-empresa'))[0].click();
    await estabilizar(fixture);
    expect(aviso()).toContain(AVISO_EMPRESA_QUE_FACTURA);
    expect(pantalla.querySelector<HTMLButtonElement>('button[id$="suscripciones-crear"]')!.disabled).toBe(false);
  });

  it('deberia filtrar por una empresa de la lista, cargada de diez en diez', async () => {
    const repositorio = new RepositorioSuscripcionesEnMemoria();
    const { fixture, pantalla } = await crear(repositorio, await registrarEmpresas(12));

    let opciones = await abrirSelector(fixture, pantalla, 'suscripciones-buscar-ruc');
    expect(opciones).toHaveLength(11);
    expect(opciones[0].textContent?.trim()).toBe('Todas');

    pantalla.querySelector<HTMLButtonElement>('.selector-paginado-mas')!.click();
    await estabilizar(fixture);
    opciones = [...pantalla.querySelectorAll<HTMLElement>('#sel-suscripciones-buscar-ruc-lista li')];
    expect(opciones).toHaveLength(13);

    opciones[1].click();
    await estabilizar(fixture);
    expect(pantalla.querySelector('#sel-suscripciones-buscar-ruc')?.textContent).toContain('Cliente');
  });
});
