// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// cortan por página y límite como lo hace el servidor.
import { armarPaginaEnMemoria, crearErrorApi, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import type { ColumnaCatalogo } from '../dominio/catalogos/interfaces/columna-catalogo';
import type { FilaCatalogo } from '../dominio/catalogos/tipos/fila-catalogo';
import type { FiltroFilasCatalogo } from '../dominio/catalogos/interfaces/filtro-filas-catalogo';
import type { DatosModulo } from '../dominio/plataforma/interfaces/datos-modulo';
import type { DatosOpcion } from '../dominio/plataforma/interfaces/datos-opcion';
import type { FiltroModulos } from '../dominio/plataforma/interfaces/filtro-modulos';
import type { FiltroOpciones } from '../dominio/plataforma/interfaces/filtro-opciones';
import type { FiltroPermisosDeRol } from '../dominio/plataforma/interfaces/filtro-permisos-de-rol';
import type { ModuloMenu } from '../dominio/plataforma/interfaces/modulo-menu';
import type { OpcionMenu } from '../dominio/plataforma/interfaces/opcion-menu';
import type { Permiso } from '../dominio/plataforma/interfaces/permiso';
import type { PermisoDeRol } from '../dominio/plataforma/interfaces/permiso-de-rol';
import type { Rol } from '../dominio/plataforma/interfaces/rol';
import type { EmpresaRegistrada } from '../dominio/empresas/interfaces/empresa-registrada';
import type { NuevaEmpresa } from '../dominio/empresas/interfaces/nueva-empresa';
import type { RepositorioEmpresas } from './interfaces/repositorio-empresas';
import type { RepositorioCatalogosSri } from './interfaces/repositorio-catalogos-sri';
import type { RepositorioMenu } from './interfaces/repositorio-menu';
import type { RepositorioRoles } from './interfaces/repositorio-roles';
import type { Shell } from './interfaces/shell';
import type { RepositorioSuscripciones } from './interfaces/repositorio-suscripciones';
import type { EmisorPlanes } from '../dominio/suscripciones/interfaces/emisor-planes';
import type { FiltroSuscripciones } from '../dominio/suscripciones/interfaces/filtro-suscripciones';
import type { NuevaSuscripcion } from '../dominio/suscripciones/interfaces/nueva-suscripcion';
import type { NuevoPago } from '../dominio/suscripciones/interfaces/nuevo-pago';
import type { PagoSuscripcion } from '../dominio/suscripciones/interfaces/pago-suscripcion';
import type { Suscripcion } from '../dominio/suscripciones/interfaces/suscripcion';

const ESTADO_CONFLICTO = 409;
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

export class RepositorioRolesEnMemoria implements RepositorioRoles {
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
  constructor(private readonly permisos: readonly string[] | null = null) {}
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return this.permisos;
  }
  navegar(): void {
    // sin efecto en las pruebas
  }
  ponerMigas(migas: readonly { label: string; href?: string }[]): void {
    this.migas = migas;
  }
  readonly empresasCreadas: string[] = [];
  avisarEmpresaCreada(ruc: string): void {
    this.empresasCreadas.push(ruc);
  }
}

function comoRegistrada(empresa: NuevaEmpresa): EmpresaRegistrada {
  return {
    ...empresa, id: empresa.ruc, activo: true, contribuyenteEspecial: false, numeroContribuyenteEspecial: null, esGranContribuyente: false,
    numeroResolucionGranContribuyente: null, agenteRetencion: null, regimenRimpe: null, establecimientoDefecto: null, puntoEmisionDefecto: null,
  };
}

export class RepositorioEmpresasEnMemoria implements RepositorioEmpresas {
  readonly creadas: NuevaEmpresa[] = [];
  readonly actualizadas: EmpresaRegistrada[] = [];
  async listar(consulta: ConsultaPagina): Promise<Pagina<EmpresaRegistrada>> {
    return armarPaginaEnMemoria(this.creadas.map(comoRegistrada), consulta);
  }

  async actualizar(empresa: EmpresaRegistrada): Promise<void> {
    this.actualizadas.push(empresa);
  }

  async crear(datos: NuevaEmpresa): Promise<void> {
    if (this.creadas.some((empresa) => empresa.ruc === datos.ruc)) {
      throw crearErrorApi(ESTADO_CONFLICTO, { codigo: 'FIR-409', message: 'Ya existe una empresa con ese RUC' });
    }
    this.creadas.push(datos);
  }
}

export class RepositorioMenuEnMemoria implements RepositorioMenu {
  readonly modulosCreados: DatosModulo[] = [];
  readonly opcionesCreadas: DatosOpcion[] = [];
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
  async listarOpciones(consulta: ConsultaPagina, filtros: FiltroOpciones): Promise<Pagina<OpcionMenu>> {
    const texto = filtros.q?.toLowerCase();
    return cortar(
      this.opciones.filter(
        (opcion) => (!filtros.modulo || opcion.modulo === filtros.modulo) && (!filtros.padre || opcion.padre === filtros.padre) && (!texto || opcion.codigo.includes(texto)),
      ),
      consulta,
    );
  }
  async crearOpcion(datos: DatosOpcion): Promise<void> {
    this.opcionesCreadas.push(datos);
    this.opciones.push(this.armarOpcion(datos));
  }
  async actualizarOpcion(codigo: string, datos: Omit<DatosOpcion, 'codigo'>): Promise<void> {
    this.opciones = this.opciones.map((opcion) => (opcion.codigo === codigo ? this.armarOpcion({ codigo, ...datos }, opcion.hijos) : opcion));
  }
  async eliminarOpcion(codigo: string): Promise<void> {
    if (this.opciones.some((opcion) => opcion.padre === codigo)) {
      throw crearErrorApi(409, { codigo: 'IDE-409-008', mensaje: `La opción ${codigo} todavía tiene opciones dentro` });
    }
    this.eliminados.push(codigo);
    this.opciones = this.opciones.filter((opcion) => opcion.codigo !== codigo);
  }

  private armarOpcion(datos: DatosOpcion, hijos = 0): OpcionMenu {
    return {
      codigo: datos.codigo, padre: datos.padre || null, modulo: datos.modulo || null, ruta: datos.ruta || null, etiqueta: datos.etiqueta,
      orden: datos.orden, permiso: datos.permiso || null, icono: datos.icono || null, hijos,
    };
  }
}

/** Doble en memoria de RepositorioCatalogosSri: dos catálogos pequeños; escribir exige ser super administrador, como en la API. */
export class RepositorioCatalogosSriEnMemoria implements RepositorioCatalogosSri {
  readonly filas = new Map<string, FilaCatalogo[]>();
  readonly columnas = new Map<string, readonly ColumnaCatalogo[]>();

  constructor(private readonly esSuperAdmin = true) {}

  agregarCatalogo(nombre: string, columnas: readonly ColumnaCatalogo[], filas: readonly FilaCatalogo[]): void {
    this.columnas.set(nombre, columnas);
    this.filas.set(nombre, filas.map((fila) => ({ ...fila })));
  }

  listarCatalogos(): Promise<readonly string[]> {
    return Promise.resolve([...this.columnas.keys()]);
  }

  listarColumnas(catalogo: string): Promise<readonly ColumnaCatalogo[]> {
    return Promise.resolve(this.columnas.get(catalogo) ?? []);
  }

  listarFilas(catalogo: string, consulta: ConsultaPagina, filtros: FiltroFilasCatalogo): Promise<Pagina<FilaCatalogo>> {
    const todas = (this.filas.get(catalogo) ?? []).filter((fila) => filtros.activo === undefined || fila['activo'] === filtros.activo)
      .filter((fila) => !filtros.vigentes || fila['activo'] === true);
    return Promise.resolve(cortar(todas, consulta));
  }

  registrar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void> {
    return this.escribir(() => {
      const filas = this.filas.get(catalogo) ?? [];
      if (filas.some((fila) => this.mismaClave(catalogo, fila, cuerpo))) {
        throw crearErrorApi(ESTADO_CONFLICTO, { codigo: 'COMP-409-701', mensaje: 'Ya existe una fila con esa clave.' });
      }
      this.filas.set(catalogo, [...filas, { activo: true, ...cuerpo }]);
    });
  }

  actualizar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void> {
    return this.escribir(() => {
      const filas = this.filas.get(catalogo) ?? [];
      if (!filas.some((fila) => this.mismaClave(catalogo, fila, cuerpo))) {
        throw crearErrorApi(ESTADO_NO_ENCONTRADO, { codigo: 'COMP-404-702', mensaje: 'No existe una fila con esa clave.' });
      }
      this.filas.set(catalogo, filas.map((fila) => (this.mismaClave(catalogo, fila, cuerpo) ? { ...fila, ...cuerpo } : fila)));
    });
  }

  cambiarEstado(catalogo: string, claves: Readonly<Record<string, unknown>>, activo: boolean): Promise<void> {
    return this.escribir(() => {
      const filas = this.filas.get(catalogo) ?? [];
      this.filas.set(catalogo, filas.map((fila) => (this.mismaClave(catalogo, fila, claves) ? { ...fila, activo } : fila)));
    });
  }

  private mismaClave(catalogo: string, fila: FilaCatalogo, otra: Readonly<Record<string, unknown>>): boolean {
    return (this.columnas.get(catalogo) ?? []).filter((columna) => columna.clave).every((columna) => fila[columna.nombre] === otra[columna.nombre]);
  }

  private escribir(cambio: () => void): Promise<void> {
    if (!this.esSuperAdmin) {
      return Promise.reject(crearErrorApi(ESTADO_PROHIBIDO, { codigo: 'IDE-403-005', mensaje: 'Solo un super administrador puede hacerlo' }));
    }
    try {
      cambio();
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error);
    }
  }
}

export class RepositorioSuscripcionesEnMemoria implements RepositorioSuscripciones {
  readonly suscripciones: Suscripcion[] = [];
  readonly creadas: NuevaSuscripcion[] = [];
  readonly pagos: NuevoPago[] = [];
  readonly anuladas: string[] = [];
  emisor: EmisorPlanes | null = null;
  /** Establecimientos activos por RUC. */
  readonly establecimientos: Record<string, readonly string[]> = {};

  async listar(consulta: ConsultaPagina, filtros: FiltroSuscripciones): Promise<Pagina<Suscripcion>> {
    return cortar(this.suscripciones.filter((suscripcion) => !filtros.ruc || suscripcion.ruc === filtros.ruc), consulta);
  }
  async crear(datos: NuevaSuscripcion): Promise<void> {
    this.creadas.push(datos);
  }
  async listarEstablecimientos(ruc: string): Promise<readonly string[]> {
    return this.establecimientos[ruc] ?? [];
  }
  async registrarPago(_id: string, pago: NuevoPago): Promise<void> {
    this.pagos.push(pago);
  }
  async listarPagos(): Promise<readonly PagoSuscripcion[]> {
    return this.pagos.map((pago, indice) => ({ id: String(indice), formaPago: pago.formaPago, valor: Number(pago.valor), valorRetenido: 0, referencia: null, pagadoEn: '2027-01-15' }));
  }
  async anular(id: string): Promise<void> {
    this.anuladas.push(id);
  }
  async obtenerEmisor(): Promise<EmisorPlanes | null> {
    return this.emisor;
  }
  async guardarEmisor(emisor: EmisorPlanes): Promise<void> {
    this.emisor = emisor;
  }
}
