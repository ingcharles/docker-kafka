import { TestBed } from '@angular/core/testing';
import type { ApiKey } from '../../dominio/cuenta/interfaces/api-key';
import type { EmpresaRol } from '../../dominio/cuenta/interfaces/empresa-rol';
import { RepositorioApiKeysEnMemoria, RepositorioEmpresasEnMemoria, RepositorioRolesEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { FachadaCuenta } from './fachada-cuenta';
import { REPOSITORIO_API_KEYS, REPOSITORIO_EMPRESAS, REPOSITORIO_ROLES, SHELL } from '../puertos';

function crearEmpresas(cantidad: number): EmpresaRol[] {
  return Array.from({ length: cantidad }, (_, i) => ({ ruc: `17${String(i).padStart(11, '0')}`, rol: 'ADMIN' }));
}

function crearApiKey(i: number): ApiKey {
  return {
    id: String(i),
    nombre: `key ${i}`,
    ruc: '1722039953001',
    rol: 'ADMIN',
    fechaCreacion: '2026-12-01T00:00:00Z',
    fechaExpiracion: '2027-12-01T00:00:00Z',
    revocada: false,
  };
}

function crearFachada(empresas = new RepositorioEmpresasEnMemoria(), apiKeys = new RepositorioApiKeysEnMemoria(), shell = new ShellEnMemoria()) {
  TestBed.configureTestingModule({
    providers: [
      FachadaCuenta,
      { provide: REPOSITORIO_EMPRESAS, useValue: empresas },
      { provide: REPOSITORIO_API_KEYS, useValue: apiKeys },
      { provide: REPOSITORIO_ROLES, useValue: new RepositorioRolesEnMemoria([{ codigo: 'ADMIN', nombre: 'Administrador', descripcion: 'x' }]) },
      { provide: SHELL, useValue: shell },
    ],
  });
  return TestBed.inject(FachadaCuenta);
}

describe('FachadaCuenta', () => {
  it('deberia cargar los roles una vez y mostrar su nombre en vez del código', async () => {
    const fachada = crearFachada();
    expect(fachada.nombreDeRol('ADMIN')).toBe('ADMIN');
    await fachada.cargarRoles();
    expect(fachada.nombreDeRol('ADMIN')).toBe('Administrador');
    expect(fachada.nombreDeRol('OTRO')).toBe('OTRO');
  });

  it('deberia pedir la empresas pagina por pagina y ordenadas por ruc', async () => {
    const repositorio = new RepositorioEmpresasEnMemoria(crearEmpresas(45));
    const fachada = crearFachada(repositorio);
    await fachada.empresas.cargar();
    expect(repositorio.consultas).toEqual([{ page: 0, limit: 10, sort: 'ruc,asc' }]);
    expect(fachada.empresas.items()).toHaveLength(10);
    await fachada.empresas.siguiente();
    expect(fachada.empresas.pagina()?.page).toBe(1);
  });

  it('deberia pasar los filtros de api-keys al repositorio y volver a la primera pagina', async () => {
    const repositorio = new RepositorioApiKeysEnMemoria(Array.from({ length: 30 }, (_, i) => crearApiKey(i)));
    const fachada = crearFachada(undefined, repositorio);
    await fachada.apiKeys.cargar(1);
    await fachada.apiKeys.aplicarFiltros({ q: 'key', revocada: false });
    expect(repositorio.filtros.at(-1)).toEqual({ q: 'key', revocada: false });
    expect(fachada.apiKeys.pagina()?.page).toBe(0);
  });

  it('deberia exportar todas las api-keys sin tocar la pagina que se esta viendo', async () => {
    const fachada = crearFachada(undefined, new RepositorioApiKeysEnMemoria(Array.from({ length: 250 }, (_, i) => crearApiKey(i))));
    await fachada.apiKeys.cargar();
    const csv = await fachada.apiKeys.exportarCsv([{ titulo: 'Nombre', valor: (apiKey) => apiKey.nombre }]);
    expect(csv?.split('\r\n')).toHaveLength(252);
    expect(fachada.apiKeys.pagina()?.page).toBe(0);
  });

  it('deberia ofrecer las empresas del usuario para la api-key y empezar con la activa del shell', async () => {
    const empresas = crearEmpresas(3);
    const fachada = crearFachada(new RepositorioEmpresasEnMemoria(empresas), undefined, new ShellEnMemoria(null, empresas[1].ruc));
    await fachada.cargarEmpresasDeApiKey();
    expect(fachada.empresasDeApiKey()).toEqual(empresas);
    expect(fachada.rucInicialDeApiKey()).toBe(empresas[1].ruc);
  });

  it('deberia empezar con la primera empresa si la activa del shell no es del usuario o no hay shell', async () => {
    const empresas = crearEmpresas(2);
    const conOtra = crearFachada(new RepositorioEmpresasEnMemoria(empresas), undefined, new ShellEnMemoria(null, '0999999999001'));
    await conOtra.cargarEmpresasDeApiKey();
    expect(conOtra.rucInicialDeApiKey()).toBe(empresas[0].ruc);
    TestBed.resetTestingModule();
    const sinShell = crearFachada(new RepositorioEmpresasEnMemoria(empresas));
    await sinShell.cargarEmpresasDeApiKey();
    expect(sinShell.rucInicialDeApiKey()).toBe(empresas[0].ruc);
  });

  it('deberia poner y quitar las migas de pan', () => {
    const shell = new ShellEnMemoria();
    const fachada = crearFachada(undefined, undefined, shell);
    fachada.mostrarMigas('Mis empresas');
    expect(shell.migas).toEqual([{ label: 'Mis empresas' }]);
    fachada.mostrarMigas(null);
    expect(shell.migas).toEqual([]);
  });
});
