import { Injectable, inject, signal } from '@angular/core';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import type { FiltroPermisosDeRol } from '../../dominio/plataforma/interfaces/filtro-permisos-de-rol';
import type { PermisoDeRol } from '../../dominio/plataforma/interfaces/permiso-de-rol';
import type { Rol } from '../../dominio/plataforma/interfaces/rol';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { REPOSITORIO_ROLES } from '../puertos';

const ORDEN_ROLES = 'codigo,asc';
const ORDEN_PERMISOS = 'permiso,asc';

export const AVISO_PERMISO_ASIGNADO = 'El rol ahora da ese permiso.';
export const AVISO_PERMISO_QUITADO = 'El rol ya no da ese permiso.';

// Caso de uso "roles y lo que da cada uno". Cualquiera con acceso al módulo lo consulta; cambiar lo que da un rol lo
// permite la API solo a un super administrador (si no lo es, el aviso de error lo dice).
@Injectable()
export class FachadaRoles extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_ROLES);

  readonly rolElegido = signal<Rol | null>(null);

  readonly roles = new FachadaListadoPaginado<Rol>(
    (consulta) => this.repositorio.listarRoles(consulta),
    undefined,
    { orden: ORDEN_ROLES },
  );

  readonly permisosDeRol = new FachadaListadoPaginado<PermisoDeRol, FiltroPermisosDeRol>(
    (consulta, filtros) => this.repositorio.listarPermisosDeRol(this.rolElegido()?.codigo ?? '', consulta, filtros),
    {},
    { orden: ORDEN_PERMISOS },
  );

  async elegirRol(rol: Rol): Promise<void> {
    this.limpiarMensajes();
    this.rolElegido.set(rol);
    await this.permisosDeRol.aplicarFiltros({});
  }

  cerrarRol(): void {
    this.rolElegido.set(null);
  }

  asignarPermiso(permiso: PermisoDeRol): Promise<boolean> {
    return this.cambiar(AVISO_PERMISO_ASIGNADO, (rol) => this.repositorio.asignarPermiso(rol, permiso.permiso));
  }

  quitarPermiso(permiso: PermisoDeRol): Promise<boolean> {
    return this.cambiar(AVISO_PERMISO_QUITADO, (rol) => this.repositorio.quitarPermiso(rol, permiso.permiso));
  }

  private cambiar(aviso: string, cambio: (rol: string) => Promise<void>): Promise<boolean> {
    const rol = this.rolElegido();
    if (rol === null) {
      return Promise.resolve(false);
    }
    return this.ejecutar(aviso, async () => {
      await cambio(rol.codigo);
      await this.permisosDeRol.cargar(this.permisosDeRol.pagina()?.page);
      await this.roles.cargar(this.roles.pagina()?.page);
    });
  }
}
