import { TestBed } from '@angular/core/testing';
import type { Rol } from '../../dominio/plataforma/interfaces/rol';
import { RepositorioRolesEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_ROLES, SHELL } from '../puertos';
import { AVISO_PERMISO_ASIGNADO, AVISO_PERMISO_QUITADO, FachadaRoles } from './fachada-roles';

const LECTURA: Rol = { codigo: 'LECTURA', nombre: 'Solo lectura', descripcion: 'Solo consulta', sistema: true, permisos: 1 };
const PERMISOS = [
  { codigo: 'inventario:read', modulo: 'inventario', accion: 'read', descripcion: 'Consultar' },
  { codigo: 'inventario:write', modulo: 'inventario', accion: 'write', descripcion: 'Cambiar' },
];

function crear(esSuperAdmin = true) {
  const catalogo = new RepositorioRolesEnMemoria([LECTURA], PERMISOS, ['inventario:read'], esSuperAdmin);
  TestBed.configureTestingModule({
    providers: [
      FachadaRoles,
      { provide: REPOSITORIO_ROLES, useValue: catalogo },
      { provide: SHELL, useValue: new ShellEnMemoria(['super-administracion:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaRoles), catalogo };
}

describe('FachadaRoles', () => {
  it('deberia listar los roles y los permisos del rol elegido con la marca de asignado', async () => {
    const { fachada } = crear();
    await fachada.roles.cargar();
    expect(fachada.roles.items()).toEqual([LECTURA]);

    await fachada.elegirRol(LECTURA);
    expect(fachada.permisosDeRol.items().map((p) => [p.permiso, p.asignado])).toEqual([['inventario:read', true], ['inventario:write', false]]);
  });

  it('deberia filtrar solo los permisos que da el rol', async () => {
    const { fachada } = crear();
    await fachada.elegirRol(LECTURA);
    await fachada.permisosDeRol.aplicarFiltros({ asignado: false });
    expect(fachada.permisosDeRol.items().map((p) => p.permiso)).toEqual(['inventario:write']);
  });

  it('deberia asignar y quitar un permiso y recargar desde la API', async () => {
    const { fachada, catalogo } = crear();
    await fachada.roles.cargar();
    await fachada.elegirRol(LECTURA);
    const escritura = fachada.permisosDeRol.items()[1];
    expect(await fachada.asignarPermiso(escritura!)).toBe(true);
    expect(catalogo.asignaciones).toEqual(['inventario:write']);
    expect(fachada.aviso()).toBe(AVISO_PERMISO_ASIGNADO);
    expect(fachada.permisosDeRol.items()[1]?.asignado).toBe(true);

    expect(await fachada.quitarPermiso(escritura!)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_PERMISO_QUITADO);
    expect(fachada.permisosDeRol.items()[1]?.asignado).toBe(false);
  });

  it('deberia mostrar el error de la API cuando quien lo intenta no es super administrador', async () => {
    const { fachada } = crear(false);
    await fachada.elegirRol(LECTURA);
    expect(await fachada.asignarPermiso(fachada.permisosDeRol.items()[1]!)).toBe(false);
    expect(fachada.errorAccion()).toContain('IDE-403-005');
  });

  it('deberia no hacer nada si no hay un rol elegido', async () => {
    const { fachada } = crear();
    expect(await fachada.quitarPermiso({ permiso: 'a:b', modulo: 'a', accion: 'b', descripcion: '', asignado: true })).toBe(false);
    fachada.cerrarRol();
    expect(fachada.rolElegido()).toBeNull();
  });
});
