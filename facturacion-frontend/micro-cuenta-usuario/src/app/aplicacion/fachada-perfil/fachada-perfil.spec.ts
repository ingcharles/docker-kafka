import { TestBed } from '@angular/core/testing';
import { ERROR_CONTRASENA_CONFIRMACION, ERROR_NOMBRES } from '../../dominio/formularios/formularios';
import { RepositorioPerfilEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_PERFIL, SHELL } from '../puertos';
import { AVISO_CONTRASENA_CAMBIADA, AVISO_PERFIL_GUARDADO, FachadaPerfil } from './fachada-perfil';

function crear() {
  const repositorio = new RepositorioPerfilEnMemoria();
  const shell = new ShellEnMemoria();
  TestBed.configureTestingModule({
    providers: [FachadaPerfil, { provide: REPOSITORIO_PERFIL, useValue: repositorio }, { provide: SHELL, useValue: shell }],
  });
  return { fachada: TestBed.inject(FachadaPerfil), repositorio, shell };
}

describe('FachadaPerfil', () => {
  it('deberia cargar el perfil y poner las migas', async () => {
    const { fachada, shell } = crear();
    await fachada.cargar();
    expect(fachada.perfil()?.email).toBe('ana@ejemplo.test');
    expect(shell.migas).toEqual([{ label: 'Mi perfil' }]);
  });

  it('deberia avisar al shell el nombre nuevo para que la barra superior lo muestre', async () => {
    const { fachada, shell } = crear();
    await fachada.guardar({ nombres: ' Luis ', apellidos: ' Mora ' });
    expect(shell.nombresAvisados).toEqual(['Luis Mora']);
  });

  it('deberia no avisar al shell cuando el guardado falla por datos invalidos', async () => {
    const { fachada, shell } = crear();
    await fachada.guardar({ nombres: '', apellidos: 'Mora' });
    expect(shell.nombresAvisados).toEqual([]);
  });

  it('deberia guardar nombres y apellidos recortados y volver a leer el perfil', async () => {
    const { fachada } = crear();
    expect(await fachada.guardar({ nombres: ' Luis ', apellidos: ' Mora ' })).toBe(true);
    expect(fachada.perfil()).toMatchObject({ nombres: 'Luis', apellidos: 'Mora' });
    expect(fachada.aviso()).toBe(AVISO_PERFIL_GUARDADO);
  });

  it('deberia no guardar un perfil invalido', async () => {
    const { fachada } = crear();
    expect(await fachada.guardar({ nombres: '', apellidos: 'Mora' })).toBe(false);
    expect(fachada.error()).toBe(ERROR_NOMBRES);
  });

  it('deberia cambiar la contrasena cuando la actual es correcta', async () => {
    const { fachada, repositorio } = crear();
    expect(await fachada.cambiarContrasena({ passwordActual: 'ClaveActual1', passwordNueva: 'ClaveNueva2' }, 'ClaveNueva2')).toBe(true);
    expect(repositorio.cambiosDeContrasena).toHaveLength(1);
    expect(fachada.aviso()).toBe(AVISO_CONTRASENA_CAMBIADA);
  });

  it('deberia mostrar el error de la API cuando la contrasena actual no es correcta', async () => {
    const { fachada } = crear();
    expect(await fachada.cambiarContrasena({ passwordActual: 'incorrecta', passwordNueva: 'ClaveNueva2' }, 'ClaveNueva2')).toBe(false);
    expect(fachada.error()).toBe('La contraseña actual no es correcta. (IDN-401-002)');
  });

  it('deberia no llamar a la API si la confirmacion no coincide', async () => {
    const { fachada, repositorio } = crear();
    expect(await fachada.cambiarContrasena({ passwordActual: 'ClaveActual1', passwordNueva: 'ClaveNueva2' }, 'otra')).toBe(false);
    expect(repositorio.cambiosDeContrasena).toEqual([]);
    expect(fachada.error()).toBe(ERROR_CONTRASENA_CONFIRMACION);
  });
});
