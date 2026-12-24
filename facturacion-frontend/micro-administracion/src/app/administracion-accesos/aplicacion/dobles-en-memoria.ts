// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// cortan por página y límite como lo hace el servidor.
import type { ElementoCatalogo } from '@facturacion-frontend/comun';
import type { CatalogoEfectosPermiso } from './interfaces/catalogo-efectos-permiso';
import { crearErrorApi, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import type { AlcanceMiembro } from '../dominio/accesos/interfaces/alcance-miembro';
import type { EfectoPermiso } from '../dominio/accesos/tipos/efecto-permiso';
import type { EstablecimientoEmpresa } from '../dominio/accesos/interfaces/establecimiento-empresa';
import type { Excepcion } from '../dominio/accesos/interfaces/excepcion';
import type { FiltroMiembros } from '../dominio/accesos/interfaces/filtro-miembros';
import type { Miembro } from '../dominio/accesos/interfaces/miembro';
import type { NuevoMiembro } from '../dominio/accesos/interfaces/nuevo-miembro';
import type { Permiso } from '../dominio/accesos/interfaces/permiso';
import type { RolAsignable } from '../dominio/accesos/interfaces/rol-asignable';
import type { PuntoEmisionEmpresa } from '../dominio/accesos/interfaces/punto-emision-empresa';
import type { RepositorioCatalogo } from './interfaces/repositorio-catalogo';
import type { RepositorioExcepciones } from './interfaces/repositorio-excepciones';
import type { RepositorioMiembros } from './interfaces/repositorio-miembros';
import type { RepositorioSedes } from './interfaces/repositorio-sedes';
import type { Shell } from './interfaces/shell';

const ESTADO_NO_ENCONTRADO = 404;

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

export class CatalogoEfectosPermisoEnMemoria implements CatalogoEfectosPermiso {
  constructor(private readonly elementos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.elementos;
  }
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
    this.miembros.push({
      usuarioId: `u-${this.miembros.length + 1}`, email: datos.email, nombres: '', apellidos: '', rol: datos.rol,
      establecimiento: datos.alcance.establecimiento || null, puntoEmision: datos.alcance.puntoEmision || null,
    });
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
  constructor(private readonly permisos: readonly Permiso[] = [], private readonly roles: readonly RolAsignable[] = []) {}
  async listarPermisos(consulta: ConsultaPagina): Promise<Pagina<Permiso>> {
    return cortar(this.permisos, consulta);
  }
  async listarRolesAsignables(consulta: ConsultaPagina): Promise<Pagina<RolAsignable>> {
    return cortar(this.roles, consulta);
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
