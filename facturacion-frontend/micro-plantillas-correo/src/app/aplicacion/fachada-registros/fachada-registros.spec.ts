import { TestBed } from '@angular/core/testing';
import { RepositorioRegistrosEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { FachadaRegistros } from './fachada-registros';
import { REPOSITORIO_REGISTROS, SHELL } from '../puertos';

function crearFachada(repositorio = new RepositorioRegistrosEnMemoria(), shell = new ShellEnMemoria()): FachadaRegistros {
  TestBed.configureTestingModule({
    providers: [FachadaRegistros, { provide: REPOSITORIO_REGISTROS, useValue: repositorio }, { provide: SHELL, useValue: shell }],
  });
  return TestBed.inject(FachadaRegistros);
}

describe('FachadaRegistros', () => {
  it('deberia cargar los registros ordenados', async () => {
    const fachada = crearFachada(new RepositorioRegistrosEnMemoria([{ id: '1', nombre: 'Pedro' }, { id: '2', nombre: 'Ana' }]));
    await fachada.cargar();
    expect(fachada.ordenados().map((r) => r.nombre)).toEqual(['Ana', 'Pedro']);
    expect(fachada.cargando()).toBe(false);
  });

  it('deberia mostrar el error de la API con su codigo', async () => {
    const fachada = crearFachada(new RepositorioRegistrosEnMemoria([], { estado: 500, cuerpo: { codigo: 'GEN-500', message: 'Falló' } }));
    await fachada.cargar();
    expect(fachada.error()).toBe('Falló (GEN-500)');
  });

  it('deberia ocultar la escritura sin el permiso del modulo', async () => {
    const fachada = crearFachada(new RepositorioRegistrosEnMemoria(), new ShellEnMemoria(['plantillas-correo:read']));
    await fachada.cargar();
    expect(fachada.puedeEscribir()).toBe(false);
  });

  it('deberia permitir escribir con el permiso o fuera del shell', async () => {
    const conPermiso = crearFachada(new RepositorioRegistrosEnMemoria(), new ShellEnMemoria(['plantillas-correo:*']));
    await conPermiso.cargar();
    expect(conPermiso.puedeEscribir()).toBe(true);
    TestBed.resetTestingModule();
    const sinShell = crearFachada();
    await sinShell.cargar();
    expect(sinShell.puedeEscribir()).toBe(true);
  });

  it('deberia crear y volver al listado', async () => {
    const shell = new ShellEnMemoria();
    const fachada = crearFachada(new RepositorioRegistrosEnMemoria(), shell);
    expect(await fachada.crear('  Ana  ')).toEqual({ id: '1', nombre: 'Ana' });
    expect(fachada.ordenados()).toHaveLength(1);
    expect(shell.navegaciones).toEqual(['listado']);
  });

  it('deberia validar antes de llamar a la API', async () => {
    const fachada = crearFachada();
    expect(await fachada.crear(' ')).toBeNull();
    expect(fachada.error()).toBe('El nombre es obligatorio.');
  });

  it('deberia informar el rechazo de la API al crear', async () => {
    const fachada = crearFachada(new RepositorioRegistrosEnMemoria([], { estado: 409, cuerpo: { message: 'Ya existe' } }));
    expect(await fachada.crear('Ana')).toBeNull();
    expect(fachada.error()).toBe('Ya existe');
  });

  it('deberia pedir al shell la pantalla nueva y las migas', () => {
    const shell = new ShellEnMemoria();
    const fachada = crearFachada(new RepositorioRegistrosEnMemoria(), shell);
    fachada.abrirNuevo();
    fachada.volverAlListado();
    fachada.mostrarMigas('Nuevo');
    fachada.mostrarMigas(null);
    expect(shell.navegaciones).toEqual(['nuevo', 'listado']);
    expect(shell.migas).toEqual([[{ label: 'Nuevo' }], []]);
  });
});
