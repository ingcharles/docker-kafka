// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// cortan por página y límite como lo hace el servidor.
import { crearErrorApi, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import type {
  AlcanceMiembro, DatosModulo, DatosOpcion, EfectoPermiso, EstablecimientoEmpresa, Excepcion, FiltroMiembros, FiltroModulos, FiltroPermisosDeRol, Miembro, ModuloMenu,
  NuevoMiembro, OpcionMenu, Permiso, PermisoDeRol, PuntoEmisionEmpresa, Rol,
} from '../dominio/accesos/accesos';
import type { RepositorioCatalogo, RepositorioExcepciones, RepositorioMenu, RepositorioMiembros, RepositorioSedes, Shell } from './puertos';

const ESTADO_NO_ENCONTRADO = 404;
const ESTADO_PROHIBIDO = 403;

function cortar<T>(todas: readonly T[], consulta: ConsultaPagina): Pagina<T> {
  const inicio = consulta.page * consulta.limit;
  return {
    items: todas.slice(inicio, inicio + consulta.limit),
    page: consulta.page,
    limit: consulta.limit,
    total: todas.length,
    totalPages: Math.ceil(todas.length / consulta.limit),
  };
}

export class RepositorioMiembrosEnMemoria implements RepositorioMiembros {
  readonly consultas: { ruc: string; consulta: ConsultaPagina; filtros: FiltroMiembros }[] = [];
  readonly agregados: NuevoMiembro[] = [];
  readonly cambios: { usuarioId: string; rol: string; alcance: AlcanceMiembro }[] = [];
  readonly revocados: string[] = [];
  private miembros: Miembro[];
  constructor(miembros: readonly Miembro[] = []) {
    this.miembros = [...miembros];
  }
  async listar(ruc: string, consulta: ConsultaPagina, filtros: FiltroMiembros): Promise<Pagina<Miembro>> {
    this.consultas.push({ ruc, consulta, filtros });
    const texto = filtros.q?.toLowerCase();
    return cortar(this.miembros.filter((miembro) => !texto || miembro.email.toLowerCase().includes(texto)), consulta);
  }
  async agregar(_ruc: string, datos: NuevoMiembro): Promise<void> {
    this.agregados.push(datos);
    this.miembros.push({ usuarioId: `u-${this.miembros.length + 1}`, email: datos.email, nombres: '', apellidos: '', rol: datos.rol });
  }
  async cambiarAcceso(_ruc: string, usuarioId: string, rol: string, alcance: AlcanceMiembro): Promise<void> {
    this.cambios.push({ usuarioId, rol, alcance });
    const { establecimiento, puntoEmision } = alcance;
    this.miembros = this.miembros.map((miembro) => (miembro.usuarioId === usuarioId ? { ...miembro, rol, establecimiento: establecimiento || null, puntoEmision: puntoEmision || null } : miembro));
  }
  async revocar(_ruc: string, usuarioId: string): Promise<void> {
    this.revocados.push(usuarioId);
    this.miembros = this.miembros.filter((miembro) => miembro.usuarioId !== usuarioId);
  }
}

export class RepositorioSedesEnMemoria implements RepositorioSedes {
  constructor(
    private readonly establecimientos: readonly EstablecimientoEmpresa[] = [],
    private readonly puntos: Readonly<Record<string, readonly PuntoEmisionEmpresa[]>> = {},
  ) {}
  async listarEstablecimientos(): Promise<readonly EstablecimientoEmpresa[]> {
    return this.establecimientos;
  }
  async listarPuntos(establecimientoId: string): Promise<readonly PuntoEmisionEmpresa[]> {
    return this.puntos[establecimientoId] ?? [];
  }
}

export class RepositorioExcepcionesEnMemoria implements RepositorioExcepciones {
  readonly guardadas: { usuarioId: string; permiso: string; efecto: EfectoPermiso }[] = [];
  private excepciones: Excepcion[];
  constructor(excepciones: readonly Excepcion[] = []) {
    this.excepciones = [...excepciones];
  }
  async listar(_ruc: string, _usuarioId: string, consulta: ConsultaPagina): Promise<Pagina<Excepcion>> {
    return cortar(this.excepciones, consulta);
  }
  async guardar(_ruc: string, usuarioId: string, permiso: string, efecto: EfectoPermiso): Promise<void> {
    this.guardadas.push({ usuarioId, permiso, efecto });
    this.excepciones = [...this.excepciones.filter((e) => e.permiso !== permiso), { permiso, descripcion: permiso, efecto }];
  }
  async quitar(_ruc: string, _usuarioId: string, permiso: string): Promise<void> {
    if (!this.excepciones.some((e) => e.permiso === permiso)) {
      throw crearErrorApi(ESTADO_NO_ENCONTRADO, { codigo: 'IDE-404-010', mensaje: `El usuario no tiene una excepción para el permiso ${permiso}` });
    }
    this.excepciones = this.excepciones.filter((e) => e.permiso !== permiso);
  }
}

export class RepositorioCatalogoEnMemoria implements RepositorioCatalogo {
  readonly asignaciones: string[] = [];
  readonly retiros: string[] = [];
  private asignados: Set<string>;
  constructor(
    private readonly roles: readonly Rol[] = [],
    private readonly permisos: readonly Permiso[] = [],
    asignados: readonly string[] = [],
    private readonly esSuperAdmin = true,
  ) {
    this.asignados = new Set(asignados);
  }
  async listarRoles(consulta: ConsultaPagina): Promise<Pagina<Rol>> {
    return cortar(this.roles, consulta);
  }
  async listarPermisos(consulta: ConsultaPagina): Promise<Pagina<Permiso>> {
    return cortar(this.permisos, consulta);
  }
  async listarPermisosDeRol(_rol: string, consulta: ConsultaPagina, filtros: FiltroPermisosDeRol): Promise<Pagina<PermisoDeRol>> {
    const vistos = this.permisos
      .map((permiso) => ({ permiso: permiso.codigo, modulo: permiso.modulo, accion: permiso.accion, descripcion: permiso.descripcion, asignado: this.asignados.has(permiso.codigo) }))
      .filter((permiso) => filtros.asignado === undefined || permiso.asignado === filtros.asignado);
    return cortar(vistos, consulta);
  }
  async asignarPermiso(_rol: string, permiso: string): Promise<void> {
    this.exigirSuperAdmin();
    this.asignaciones.push(permiso);
    this.asignados.add(permiso);
  }
  async quitarPermiso(_rol: string, permiso: string): Promise<void> {
    this.exigirSuperAdmin();
    this.retiros.push(permiso);
    this.asignados.delete(permiso);
  }
  private exigirSuperAdmin(): void {
    if (!this.esSuperAdmin) {
      throw crearErrorApi(ESTADO_PROHIBIDO, { codigo: 'IDE-403-005', mensaje: 'Solo un super administrador puede hacerlo' });
    }
  }
}

export class ShellEnMemoria implements Shell {
  migas: readonly { label: string; href?: string }[] = [];
  constructor(private readonly permisos: readonly string[] | null = null, private readonly ruc: string | null = null) {}
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return this.permisos;
  }
  async obtenerEmpresaActiva(): Promise<string | null> {
    return this.ruc;
  }
  navegar(): void {
    // sin efecto en las pruebas
  }
  ponerMigas(migas: readonly { label: string; href?: string }[]): void {
    this.migas = migas;
  }
}

export class RepositorioMenuEnMemoria implements RepositorioMenu {
  readonly modulosCreados: DatosModulo[] = [];
  readonly opcionesCreadas: { modulo: string; datos: DatosOpcion }[] = [];
  readonly eliminados: string[] = [];
  private modulos: ModuloMenu[];
  private opciones: OpcionMenu[];
  constructor(modulos: readonly ModuloMenu[] = [], opciones: readonly OpcionMenu[] = []) {
    this.modulos = [...modulos];
    this.opciones = [...opciones];
  }
  async listarModulos(consulta: ConsultaPagina, filtros: FiltroModulos): Promise<Pagina<ModuloMenu>> {
    const texto = filtros.q?.toLowerCase();
    return cortar(this.modulos.filter((modulo) => !texto || modulo.codigo.includes(texto)), consulta);
  }
  async crearModulo(datos: DatosModulo): Promise<void> {
    this.modulosCreados.push(datos);
    this.modulos.push({ ...datos, icono: datos.icono || null, opciones: 0 });
  }
  async actualizarModulo(codigo: string, datos: Omit<DatosModulo, 'codigo'>): Promise<void> {
    this.modulos = this.modulos.map((modulo) => (modulo.codigo === codigo ? { ...modulo, ...datos, icono: datos.icono || null } : modulo));
  }
  async eliminarModulo(codigo: string): Promise<void> {
    if (this.opciones.some((opcion) => opcion.modulo === codigo)) {
      throw crearErrorApi(409, { codigo: 'IDE-409-007', mensaje: `El módulo ${codigo} todavía tiene pantallas` });
    }
    this.eliminados.push(codigo);
    this.modulos = this.modulos.filter((modulo) => modulo.codigo !== codigo);
  }
  async listarOpciones(modulo: string, consulta: ConsultaPagina): Promise<Pagina<OpcionMenu>> {
    return cortar(this.opciones.filter((opcion) => opcion.modulo === modulo), consulta);
  }
  async crearOpcion(modulo: string, datos: DatosOpcion): Promise<void> {
    this.opcionesCreadas.push({ modulo, datos });
    this.opciones.push({ modulo, ...datos, icono: datos.icono || null });
  }
  async actualizarOpcion(modulo: string, ruta: string, datos: Omit<DatosOpcion, 'ruta'>): Promise<void> {
    this.opciones = this.opciones.map((opcion) => (opcion.modulo === modulo && opcion.ruta === ruta ? { ...opcion, ...datos, icono: datos.icono || null } : opcion));
  }
  async eliminarOpcion(modulo: string, ruta: string): Promise<void> {
    this.eliminados.push(`${modulo}/${ruta}`);
    this.opciones = this.opciones.filter((opcion) => !(opcion.modulo === modulo && opcion.ruta === ruta));
  }
}
