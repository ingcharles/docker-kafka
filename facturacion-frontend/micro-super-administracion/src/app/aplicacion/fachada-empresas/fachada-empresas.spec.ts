import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ERROR_RUC } from '../../dominio/empresas/empresas';
import { RepositorioCatalogosSriEnMemoria, RepositorioEmpresasEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_CATALOGOS_SRI, REPOSITORIO_EMPRESAS, SHELL } from '../puertos';
import { AVISO_EMPRESA_ACTUALIZADA, AVISO_EMPRESA_CREADA, FachadaEmpresas } from './fachada-empresas';

const NUEVA = { ruc: '1790012345001', razonSocial: 'Mi empresa', nombreComercial: '', direccionMatriz: 'Quito', obligadoContabilidad: false, ambiente: '1' };

function crear() {
  const repositorio = new RepositorioEmpresasEnMemoria();
  const shell = new ShellEnMemoria(['super-administracion:*']);
  TestBed.configureTestingModule({
    providers: [
      FachadaEmpresas,
      { provide: REPOSITORIO_EMPRESAS, useValue: repositorio },
      { provide: REPOSITORIO_CATALOGOS_SRI, useValue: new RepositorioCatalogosSriEnMemoria() },
      { provide: SHELL, useValue: shell },
    ],
  });
  return { fachada: TestBed.inject(FachadaEmpresas), repositorio, shell };
}

describe('FachadaEmpresas', () => {
  it('deberia listar las empresas registradas', async () => {
    const { fachada, repositorio } = crear();
    await repositorio.crear(NUEVA);
    await fachada.listado.cargar();
    expect(fachada.listado.pagina()?.items).toEqual([expect.objectContaining(NUEVA)]);
  });

  it('deberia actualizar la empresa conservando lo que la pantalla no muestra', async () => {
    const { fachada, repositorio } = crear();
    await repositorio.crear(NUEVA);
    await fachada.listado.cargar();
    const registrada = { ...fachada.listado.pagina()!.items[0], agenteRetencion: '1', razonSocial: 'Otro nombre' };
    expect(await fachada.actualizar(registrada)).toBe(true);
    expect(repositorio.actualizadas).toEqual([registrada]);
    expect(fachada.aviso()).toBe(AVISO_EMPRESA_ACTUALIZADA);
  });

  it('deberia crear la empresa, avisar al shell y dejarla en la lista', async () => {
    const { fachada, repositorio, shell } = crear();
    expect(await fachada.crear(NUEVA)).toBe(true);
    expect(repositorio.creadas).toEqual([NUEVA]);
    expect(shell.empresasCreadas).toEqual([NUEVA.ruc]);
    expect(fachada.aviso()).toBe(AVISO_EMPRESA_CREADA);
    expect(fachada.listado.pagina()?.items).toEqual([expect.objectContaining(NUEVA)]);
  });

  it('deberia no llamar a la API si falta un dato y decir cual', async () => {
    const { fachada, repositorio } = crear();
    expect(await fachada.crear({ ...NUEVA, ruc: '123' })).toBe(false);
    expect(repositorio.creadas).toEqual([]);
    expect(fachada.errorAccion()).toContain(ERROR_RUC);
  });

  it('deberia mostrar el error de la API si el RUC ya existe y no avisar al shell', async () => {
    const { fachada, shell } = crear();
    await fachada.crear(NUEVA);
    expect(await fachada.crear(NUEVA)).toBe(false);
    expect(fachada.errorAccion()).toContain('FIR-409');
    expect(shell.empresasCreadas).toEqual([NUEVA.ruc]);
  });
});
