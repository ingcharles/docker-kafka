import { Injectable, inject, signal } from '@angular/core';
import { LIMITE_MAXIMO } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import type { EfectoPermiso, Excepcion, FiltroMiembros, Miembro, NuevoMiembro, Permiso } from '../../dominio/accesos/accesos';
import { validarNuevoMiembro, validarPermiso, validarRuc } from '../../dominio/formularios/formularios';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { REPOSITORIO_CATALOGO, REPOSITORIO_EXCEPCIONES, REPOSITORIO_MIEMBROS } from '../puertos';

const ORDEN_MIEMBROS = 'email,asc';
const ORDEN_EXCEPCIONES = 'permiso,asc';
const ORDEN_PERMISOS = 'codigo,asc';

export const AVISO_MIEMBRO_AGREGADO = 'Persona agregada a la empresa.';
export const AVISO_ROL_CAMBIADO = 'Rol actualizado; sus api-keys vigentes se revocaron.';
export const AVISO_MIEMBRO_REVOCADO = 'Se quitó el acceso de la persona.';
export const AVISO_EXCEPCION_GUARDADA = 'Excepción guardada.';
export const AVISO_EXCEPCION_QUITADA = 'Excepción quitada: la persona vuelve a lo que da su rol.';

export const ERROR_SIN_EMPRESA_ACTIVA = 'No hay una empresa activa. Elige una en la barra superior.';

// Caso de uso "personas de una empresa y sus excepciones". Un ADMIN elige su empresa (RUC), ve a las personas con
// acceso y, por cada una, los permisos que se le agregan o quitan sobre su rol. Los listados los corta la API.
@Injectable()
export class FachadaPersonas extends EstadoAcciones {
  private readonly repositorioMiembros = inject(REPOSITORIO_MIEMBROS);
  private readonly repositorioExcepciones = inject(REPOSITORIO_EXCEPCIONES);
  private readonly repositorioCatalogo = inject(REPOSITORIO_CATALOGO);

  readonly ruc = signal('');
  readonly seleccionada = signal<Miembro | null>(null);
  /** Permisos que se pueden elegir al crear una excepción (el catálogo, ordenado por código). */
  readonly permisosDisponibles = signal<readonly Permiso[]>([]);

  readonly miembros = new FachadaListadoPaginado<Miembro, FiltroMiembros>(
    (consulta, filtros) => this.repositorioMiembros.listar(this.ruc(), consulta, filtros),
    {},
    { orden: ORDEN_MIEMBROS },
  );

  readonly excepciones = new FachadaListadoPaginado<Excepcion>(
    (consulta) => this.repositorioExcepciones.listar(this.ruc(), this.seleccionada()?.usuarioId ?? '', consulta),
    undefined,
    { orden: ORDEN_EXCEPCIONES },
  );

  /** Trabaja con la empresa que el usuario eligió en el shell; sin empresa activa lo avisa y no llama a la API. */
  async usarEmpresaDelShell(): Promise<boolean> {
    const ruc = await this.shell.obtenerEmpresaActiva();
    return ruc ? this.elegirEmpresa(ruc) : this.fallar([ERROR_SIN_EMPRESA_ACTIVA]);
  }

  /** Fija la empresa con la que se trabaja y carga sus personas; con un RUC inválido avisa y no llama a la API. */
  async elegirEmpresa(ruc: string): Promise<boolean> {
    const errores = validarRuc(ruc);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    this.limpiarMensajes();
    this.ruc.set(ruc.trim());
    this.seleccionada.set(null);
    await this.miembros.cargar();
    return this.miembros.error() === undefined;
  }

  async agregarMiembro(datos: NuevoMiembro): Promise<boolean> {
    const errores = validarNuevoMiembro(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_MIEMBRO_AGREGADO, async () => {
      await this.repositorioMiembros.agregar(this.ruc(), { email: datos.email.trim(), rol: datos.rol });
      await this.miembros.cargar();
    });
  }

  cambiarRol(miembro: Miembro, rol: string): Promise<boolean> {
    return this.ejecutar(AVISO_ROL_CAMBIADO, async () => {
      await this.repositorioMiembros.cambiarRol(this.ruc(), miembro.usuarioId, rol);
      await this.miembros.cargar(this.miembros.pagina()?.page);
    });
  }

  revocarMiembro(miembro: Miembro): Promise<boolean> {
    return this.ejecutar(AVISO_MIEMBRO_REVOCADO, async () => {
      await this.repositorioMiembros.revocar(this.ruc(), miembro.usuarioId);
      if (this.seleccionada()?.usuarioId === miembro.usuarioId) {
        this.seleccionada.set(null);
      }
      await this.miembros.cargar(this.miembros.pagina()?.page);
    });
  }

  async verExcepciones(miembro: Miembro): Promise<void> {
    this.limpiarMensajes();
    this.seleccionada.set(miembro);
    await Promise.all([this.excepciones.cargar(), this.cargarPermisosDisponibles()]);
  }

  cerrarExcepciones(): void {
    this.seleccionada.set(null);
  }

  async guardarExcepcion(permiso: string, efecto: EfectoPermiso): Promise<boolean> {
    const errores = validarPermiso(permiso);
    const miembro = this.seleccionada();
    if (miembro === null || errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_EXCEPCION_GUARDADA, async () => {
      await this.repositorioExcepciones.guardar(this.ruc(), miembro.usuarioId, permiso, efecto);
      await this.excepciones.cargar();
    });
  }

  async quitarExcepcion(excepcion: Excepcion): Promise<boolean> {
    const miembro = this.seleccionada();
    if (miembro === null) {
      return false;
    }
    return this.ejecutar(AVISO_EXCEPCION_QUITADA, async () => {
      await this.repositorioExcepciones.quitar(this.ruc(), miembro.usuarioId, excepcion.permiso);
      await this.excepciones.cargar(this.excepciones.pagina()?.page);
    });
  }

  private async cargarPermisosDisponibles(): Promise<void> {
    if (this.permisosDisponibles().length > 0) {
      return;
    }
    const pagina = await this.repositorioCatalogo.listarPermisos({ page: 0, limit: LIMITE_MAXIMO, sort: ORDEN_PERMISOS });
    this.permisosDisponibles.set(pagina.items);
  }
}
