// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// cortan por página y límite como lo hace el servidor.
import { crearErrorApi, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import type { ApiKey } from '../dominio/cuenta/interfaces/api-key';
import type { ApiKeyCreada } from '../dominio/cuenta/interfaces/api-key-creada';
import type { CambioContrasena } from '../dominio/cuenta/interfaces/cambio-contrasena';
import type { EmpresaRol } from '../dominio/cuenta/interfaces/empresa-rol';
import type { FiltroApiKeys } from '../dominio/cuenta/interfaces/filtro-api-keys';
import type { NuevaApiKey } from '../dominio/cuenta/interfaces/nueva-api-key';
import type { Perfil } from '../dominio/cuenta/interfaces/perfil';
import type { PerfilEditable } from '../dominio/cuenta/interfaces/perfil-editable';
import type { RolAsignable } from '../dominio/cuenta/interfaces/rol-asignable';
import type { RepositorioApiKeys } from './interfaces/repositorio-api-keys';
import type { RepositorioEmpresas } from './interfaces/repositorio-empresas';
import type { RepositorioPerfil } from './interfaces/repositorio-perfil';
import type { RepositorioRoles } from './interfaces/repositorio-roles';
import type { Shell } from './interfaces/shell';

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

const ESTADO_CONFLICTO = 409;
const ESTADO_NO_AUTORIZADO = 401;

export class RepositorioEmpresasEnMemoria implements RepositorioEmpresas {
  readonly consultas: ConsultaPagina[] = [];
  readonly abandonadas: string[] = [];
  private empresas: EmpresaRol[];
  constructor(empresas: readonly EmpresaRol[] = []) {
    this.empresas = [...empresas];
  }
  async listar(consulta: ConsultaPagina): Promise<Pagina<EmpresaRol>> {
    this.consultas.push(consulta);
    return cortar(this.empresas, consulta);
  }
  async abandonar(ruc: string): Promise<void> {
    this.abandonadas.push(ruc);
    this.empresas = this.empresas.filter((empresa) => empresa.ruc !== ruc);
  }
}

export class RepositorioApiKeysEnMemoria implements RepositorioApiKeys {
  readonly filtros: FiltroApiKeys[] = [];
  readonly creadas: NuevaApiKey[] = [];
  private apiKeys: ApiKey[];
  constructor(apiKeys: readonly ApiKey[] = []) {
    this.apiKeys = [...apiKeys];
  }
  async listar(consulta: ConsultaPagina, filtros: FiltroApiKeys): Promise<Pagina<ApiKey>> {
    this.filtros.push(filtros);
    return cortar(this.apiKeys, consulta);
  }
  /** Igual que el servidor: no admite dos api-keys con el mismo nombre. */
  async crear(datos: NuevaApiKey): Promise<ApiKeyCreada> {
    if (this.apiKeys.some((apiKey) => apiKey.nombre === datos.nombre)) {
      throw crearErrorApi(ESTADO_CONFLICTO, { codigo: 'IDN-409-004', mensaje: 'Ya existe una api-key con ese nombre.' });
    }
    this.creadas.push(datos);
    const ahora = new Date().toISOString();
    const apiKey: ApiKey = {
      id: String(this.apiKeys.length + 1), nombre: datos.nombre, ruc: datos.ruc, rol: 'ADMIN',
      establecimiento: datos.establecimiento ?? null, puntoEmision: datos.puntoEmision ?? null,
      fechaCreacion: ahora, fechaExpiracion: ahora, revocada: false,
    };
    this.apiKeys = [apiKey, ...this.apiKeys];
    const { revocada, ...creada } = apiKey;
    void revocada;
    return { ...creada, valor: `valor-secreto-${apiKey.id}` };
  }
  async revocar(id: string): Promise<void> {
    this.apiKeys = this.apiKeys.map((apiKey) => (apiKey.id === id ? { ...apiKey, revocada: true } : apiKey));
  }
}

export class RepositorioPerfilEnMemoria implements RepositorioPerfil {
  readonly cambiosDeContrasena: CambioContrasena[] = [];
  constructor(
    private perfil: Perfil = { email: 'ana@ejemplo.test', nombres: 'Ana', apellidos: 'Paz' },
    private readonly contrasenaActual = 'ClaveActual1',
  ) {}
  async obtener(): Promise<Perfil> {
    return this.perfil;
  }
  async actualizar(datos: PerfilEditable): Promise<void> {
    this.perfil = { ...this.perfil, ...datos };
  }
  async cambiarContrasena(datos: CambioContrasena): Promise<void> {
    if (datos.passwordActual !== this.contrasenaActual) {
      throw crearErrorApi(ESTADO_NO_AUTORIZADO, { codigo: 'IDN-401-002', mensaje: 'La contraseña actual no es correcta.' });
    }
    this.cambiosDeContrasena.push(datos);
  }
}

export class RepositorioRolesEnMemoria implements RepositorioRoles {
  constructor(private readonly roles: readonly RolAsignable[] = []) {}
  async listarAsignables(consulta: ConsultaPagina): Promise<Pagina<RolAsignable>> {
    return cortar(this.roles, consulta);
  }
}

export class ShellEnMemoria implements Shell {
  migas: readonly { label: string; href?: string }[] = [];
  constructor(
    private readonly permisos: readonly string[] | null = null,
    private readonly empresaActiva: string | null = null,
  ) {}
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return this.permisos;
  }
  async obtenerEmpresaActiva(): Promise<string | null> {
    return this.empresaActiva;
  }
  navegar(): void {
    // sin efecto en las pruebas
  }
  ponerMigas(migas: readonly { label: string; href?: string }[]): void {
    this.migas = migas;
  }
  nombresAvisados: string[] = [];
  avisarPerfilActualizado(nombre: string): void {
    this.nombresAvisados.push(nombre);
  }
}
