import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError, puede } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import type { ApiKey } from '../../dominio/cuenta/interfaces/api-key';
import type { ApiKeyCreada } from '../../dominio/cuenta/interfaces/api-key-creada';
import type { EmpresaRol } from '../../dominio/cuenta/interfaces/empresa-rol';
import type { FiltroApiKeys } from '../../dominio/cuenta/interfaces/filtro-api-keys';
import type { NuevaApiKey } from '../../dominio/cuenta/interfaces/nueva-api-key';
import type { RolAsignable } from '../../dominio/cuenta/interfaces/rol-asignable';
import { validarNuevaApiKey } from '../../dominio/formularios/formularios';
import { REPOSITORIO_API_KEYS, REPOSITORIO_EMPRESAS, REPOSITORIO_ROLES, SHELL } from '../puertos';

const ORDEN_EMPRESAS = 'ruc,asc';
/** Empresas que se ofrecen al crear una api-key: todas las del usuario (son pocas), en una sola página. */
const LIMITE_EMPRESAS_DE_API_KEY = 200;
const LIMITE_ROLES = 200;
const ORDEN_API_KEYS = 'fechaCreacion,desc';
const ORDEN_ROLES = 'nombre,asc';
const PERMISO_ESCRITURA = 'cuenta-usuario:write';
const SEPARADOR_ERRORES = ' ';

export const AVISO_API_KEY_CREADA = 'Api-key creada. Copia el valor ahora: no se puede volver a consultar.';
export const AVISO_API_KEY_REVOCADA = 'Api-key revocada.';
export const AVISO_EMPRESA_ABANDONADA = 'Saliste de la empresa.';

// Fachada (caso de uso) de la cuenta: los listados usan el estado paginado común y las acciones (crear y revocar
// api-keys, salir de una empresa) recargan el listado desde la API. No conoce HTTP ni el DOM: depende de los puertos.
@Injectable()
export class FachadaCuenta {
  private readonly shell = inject(SHELL);
  private readonly repositorioEmpresas = inject(REPOSITORIO_EMPRESAS);
  private readonly repositorioApiKeys = inject(REPOSITORIO_API_KEYS);
  private readonly repositorioRoles = inject(REPOSITORIO_ROLES);

  readonly empresas = new FachadaListadoPaginado<EmpresaRol>(
    (consulta) => this.repositorioEmpresas.listar(consulta),
    undefined,
    { orden: ORDEN_EMPRESAS },
  );

  readonly apiKeys = new FachadaListadoPaginado<ApiKey, FiltroApiKeys>(
    (consulta, filtros) => this.repositorioApiKeys.listar(consulta, filtros),
    {},
    { orden: ORDEN_API_KEYS },
  );

  /** Empresas del usuario entre las que elige para quién es la api-key. */
  readonly empresasDeApiKey = signal<readonly EmpresaRol[]>([]);
  /** RUC con el que empieza el alta: la empresa activa del shell si es una de las del usuario, si no la primera. */
  readonly rucInicialDeApiKey = signal('');
  /** Roles que se pueden dar en una empresa, con el nombre que se muestra (vienen de la base). */
  readonly roles = signal<readonly RolAsignable[]>([]);
  readonly puedeEscribir = signal(false);
  readonly ocupado = signal(false);
  readonly aviso = signal<string | undefined>(undefined);
  readonly errorAccion = signal<string | undefined>(undefined);
  /** La api-key recién creada, con su valor: se muestra una sola vez y se descarta con `descartarClave`. */
  readonly apiKeyCreada = signal<ApiKeyCreada | null>(null);

  /** El nombre para mostrar de un rol; si no se conoce (o aún no cargó la lista) se muestra su código. */
  nombreDeRol(codigo: string): string {
    return this.roles().find((rol) => rol.codigo === codigo)?.nombre ?? codigo;
  }

  async cargarRoles(): Promise<void> {
    if (this.roles().length > 0) {
      return;
    }
    try {
      const pagina = await this.repositorioRoles.listarAsignables({ page: 0, limit: LIMITE_ROLES, sort: ORDEN_ROLES });
      this.roles.set(pagina.items);
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
    }
  }

  async cargarPermisos(): Promise<void> {
    const permisos = await this.shell.obtenerPermisos();
    this.puedeEscribir.set(permisos !== null && puede(permisos, PERMISO_ESCRITURA));
  }

  async cargarEmpresasDeApiKey(): Promise<void> {
    try {
      const pagina = await this.repositorioEmpresas.listar({ page: 0, limit: LIMITE_EMPRESAS_DE_API_KEY, sort: ORDEN_EMPRESAS });
      const activa = await this.shell.obtenerEmpresaActiva();
      this.empresasDeApiKey.set(pagina.items);
      this.rucInicialDeApiKey.set(pagina.items.find((empresa) => empresa.ruc === activa)?.ruc ?? pagina.items[0]?.ruc ?? '');
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
    }
  }

  async crearApiKey(datos: NuevaApiKey): Promise<boolean> {
    const errores = validarNuevaApiKey(datos);
    if (errores.length > 0) {
      this.errorAccion.set(errores.join(SEPARADOR_ERRORES));
      return false;
    }
    return this.ejecutar(AVISO_API_KEY_CREADA, async () => {
      this.apiKeyCreada.set(await this.repositorioApiKeys.crear(limpiar(datos)));
      await this.apiKeys.cargar();
    });
  }

  revocarApiKey(apiKey: ApiKey): Promise<boolean> {
    return this.ejecutar(AVISO_API_KEY_REVOCADA, async () => {
      await this.repositorioApiKeys.revocar(apiKey.id);
      await this.apiKeys.cargar(this.apiKeys.pagina()?.page);
    });
  }

  abandonarEmpresa(empresa: EmpresaRol): Promise<boolean> {
    return this.ejecutar(AVISO_EMPRESA_ABANDONADA, async () => {
      await this.repositorioEmpresas.abandonar(empresa.ruc);
      await this.empresas.cargar();
    });
  }

  limpiarMensajes(): void {
    this.aviso.set(undefined);
    this.errorAccion.set(undefined);
  }

  descartarClave(): void {
    this.apiKeyCreada.set(null);
  }

  mostrarMigas(etiqueta: string | null): void {
    this.shell.ponerMigas(etiqueta ? [{ label: etiqueta }] : []);
  }

  private async ejecutar(avisoExito: string, accion: () => Promise<void>): Promise<boolean> {
    this.ocupado.set(true);
    this.aviso.set(undefined);
    this.errorAccion.set(undefined);
    try {
      await accion();
      this.aviso.set(avisoExito);
      return true;
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
      return false;
    } finally {
      this.ocupado.set(false);
    }
  }
}

/** Los campos opcionales vacíos no se envían: la API los interpreta como "toda la empresa". */
function limpiar(datos: NuevaApiKey): NuevaApiKey {
  const establecimiento = datos.establecimiento?.trim();
  const puntoEmision = datos.puntoEmision?.trim();
  return {
    nombre: datos.nombre.trim(),
    ruc: datos.ruc,
    expiracionEnDias: datos.expiracionEnDias,
    ...(establecimiento ? { establecimiento } : {}),
    ...(establecimiento && puntoEmision ? { puntoEmision } : {}),
  };
}
