import { Injectable, inject, signal } from '@angular/core';
import { LIMITE_MAXIMO, obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import type { AlcanceMiembro } from '../../dominio/accesos/interfaces/alcance-miembro';
import type { EfectoPermiso } from '../../dominio/accesos/tipos/efecto-permiso';
import type { EstablecimientoEmpresa } from '../../dominio/accesos/interfaces/establecimiento-empresa';
import type { Excepcion } from '../../dominio/accesos/interfaces/excepcion';
import type { FiltroMiembros } from '../../dominio/accesos/interfaces/filtro-miembros';
import type { Miembro } from '../../dominio/accesos/interfaces/miembro';
import type { NuevoMiembro } from '../../dominio/accesos/interfaces/nuevo-miembro';
import type { Permiso } from '../../dominio/accesos/interfaces/permiso';
import type { PuntoEmisionEmpresa } from '../../dominio/accesos/interfaces/punto-emision-empresa';
import type { RolAsignable } from '../../dominio/accesos/interfaces/rol-asignable';
import { validarAcceso, validarNuevoMiembro, validarPermiso, validarRuc } from '../../dominio/formularios/formularios';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { CATALOGO_EFECTOS_PERMISO, REPOSITORIO_CATALOGO, REPOSITORIO_EXCEPCIONES, REPOSITORIO_MIEMBROS, REPOSITORIO_SEDES } from '../puertos';

const ORDEN_MIEMBROS = 'email,asc';
const ORDEN_EXCEPCIONES = 'permiso,asc';
const ORDEN_PERMISOS = 'codigo,asc';
const ORDEN_ROLES = 'nombre,asc';

export const AVISO_MIEMBRO_AGREGADO = 'Usuario agregado a la empresa.';
export const AVISO_ACCESO_CAMBIADO = 'Rol y alcance actualizados; sus api-keys vigentes se revocaron.';
export const AVISO_MIEMBRO_REVOCADO = 'Se quitó el acceso del usuario.';
export const AVISO_EXCEPCION_GUARDADA = 'Excepción guardada.';
export const AVISO_EXCEPCION_QUITADA = 'Excepción quitada: el usuario vuelve a lo que da su rol.';

export const ERROR_SIN_EMPRESA_ACTIVA = 'No hay una empresa activa. Elige una en la barra superior.';

// Caso de uso "usuarios de una empresa y sus excepciones". Un ADMIN elige su empresa (RUC), ve a los usuarios con
// acceso y, por cada una, los permisos que se le agregan o quitan sobre su rol. Los listados los corta la API.
@Injectable()
export class FachadaUsuarios extends EstadoAcciones {
  private readonly repositorioMiembros = inject(REPOSITORIO_MIEMBROS);
  private readonly repositorioExcepciones = inject(REPOSITORIO_EXCEPCIONES);
  private readonly repositorioCatalogo = inject(REPOSITORIO_CATALOGO);
  private readonly repositorioSedes = inject(REPOSITORIO_SEDES);
  private readonly catalogoEfectos = inject(CATALOGO_EFECTOS_PERMISO);

  readonly efectos = new ListaCatalogo(() => this.catalogoEfectos.listar());

  readonly ruc = signal('');
  readonly seleccionada = signal<Miembro | null>(null);
  /** Permisos que se pueden elegir al crear una excepción (el catálogo, ordenado por código). */
  readonly permisosDisponibles = signal<readonly Permiso[]>([]);
  /** Roles que se pueden dar a una persona de la empresa, con el nombre que se muestra (vienen de la base). */
  readonly roles = signal<readonly RolAsignable[]>([]);
  /** Establecimientos y puntos de emisión que se pueden elegir como alcance de un usuario. */
  readonly establecimientos = signal<readonly EstablecimientoEmpresa[]>([]);
  readonly puntos = signal<readonly PuntoEmisionEmpresa[]>([]);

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

  /** Fija la empresa con la que se trabaja y carga sus usuarios; con un RUC inválido avisa y no llama a la API. */
  async elegirEmpresa(ruc: string): Promise<boolean> {
    const errores = validarRuc(ruc);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    this.limpiarMensajes();
    this.ruc.set(ruc.trim());
    this.seleccionada.set(null);
    this.establecimientos.set([]);
    this.puntos.set([]);
    void this.efectos.cargar();
    await this.miembros.cargar();
    return this.miembros.error() === undefined;
  }

  async agregarMiembro(datos: NuevoMiembro): Promise<boolean> {
    const errores = validarNuevoMiembro(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_MIEMBRO_AGREGADO, async () => {
      await this.repositorioMiembros.agregar(this.ruc(), { email: datos.email.trim(), nombres: datos.nombres.trim(), apellidos: datos.apellidos.trim(), rol: datos.rol, alcance: datos.alcance });
      await this.miembros.cargar();
    });
  }

  /** Cambia el rol y el alcance del usuario; la API reemplaza los dos a la vez, por eso siempre van juntos. */
  async cambiarAcceso(miembro: Miembro, rol: string, alcance: AlcanceMiembro): Promise<boolean> {
    const errores = validarAcceso(rol, alcance);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_ACCESO_CAMBIADO, async () => {
      await this.repositorioMiembros.cambiarAcceso(this.ruc(), miembro.usuarioId, rol, alcance);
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

  /** Trae los establecimientos de la empresa una sola vez, para elegir el alcance. */
  async cargarEstablecimientos(): Promise<void> {
    if (this.establecimientos().length > 0) {
      return;
    }
    try {
      this.establecimientos.set(await this.repositorioSedes.listarEstablecimientos());
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
    }
  }

  /** Trae los puntos de emisión del establecimiento con ese código; sin código (todos) no hay puntos que elegir. */
  async cargarPuntos(codigoEstablecimiento: string): Promise<void> {
    const establecimiento = this.establecimientos().find((candidato) => candidato.codigo === codigoEstablecimiento);
    if (establecimiento === undefined) {
      this.puntos.set([]);
      return;
    }
    try {
      this.puntos.set(await this.repositorioSedes.listarPuntos(establecimiento.id));
    } catch (error) {
      this.puntos.set([]);
      this.errorAccion.set(obtenerMensajeDeError(error));
    }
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

  /** El nombre para mostrar de un rol; si no se conoce (o aún no cargó la lista) se muestra su código. */
  nombreDeRol(codigo: string): string {
    return this.roles().find((rol) => rol.codigo === codigo)?.nombre ?? codigo;
  }

  async cargarRoles(): Promise<void> {
    if (this.roles().length > 0) {
      return;
    }
    try {
      const pagina = await this.repositorioCatalogo.listarRolesAsignables({ page: 0, limit: LIMITE_MAXIMO, sort: ORDEN_ROLES });
      this.roles.set(pagina.items);
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
    }
  }

  private async cargarPermisosDisponibles(): Promise<void> {
    if (this.permisosDisponibles().length > 0) {
      return;
    }
    const pagina = await this.repositorioCatalogo.listarPermisos({ page: 0, limit: LIMITE_MAXIMO, sort: ORDEN_PERMISOS });
    this.permisosDisponibles.set(pagina.items);
  }
}
