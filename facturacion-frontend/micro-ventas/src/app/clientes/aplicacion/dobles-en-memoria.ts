// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// filtran y cortan por página como lo hace el servidor, y rechazan una identificación repetida (409).
import { ErrorApi, type ConsultaPagina, type ElementoCatalogo, type Pagina } from '@facturacion-frontend/comun';
import type { Cliente } from '../dominio/cliente/interfaces/cliente';
import type { DatosCliente } from '../dominio/cliente/interfaces/datos-cliente';
import type { FiltrosClientes } from '../dominio/cliente/interfaces/filtros-clientes';
import type { CatalogoTiposIdentificacion } from './interfaces/catalogo-tipos-identificacion';
import type { EscrituraClientes } from './interfaces/escritura-clientes';
import type { LecturaClientes } from './interfaces/lectura-clientes';
import type { Shell } from './interfaces/shell';

export class CatalogoTiposIdentificacionEnMemoria implements CatalogoTiposIdentificacion {
  constructor(private readonly tipos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.tipos;
  }
}

const FECHA = '2026-12-08T10:00:00Z';
const ESTADO_CONFLICTO = 409;
export const CODIGO_CLIENTE_DUPLICADO = 'COMP-409-801';

export function crearCliente(id: string, cambios: Partial<Cliente> = {}): Cliente {
  return {
    id, tipoIdentificacion: '05', identificacion: `ID-${id}`, razonSocial: `Cliente ${id}`,
    correo: null, direccion: null, telefono: null, activo: true, creadoEn: FECHA, ...cambios,
  };
}

function vaciarANulo(valor: string): string | null {
  return valor.trim() === '' ? null : valor.trim();
}

export class ClientesEnMemoria implements LecturaClientes, EscrituraClientes {
  readonly creados: DatosCliente[] = [];
  readonly estados: { id: string; activo: boolean }[] = [];
  ultimosFiltros: FiltrosClientes = {};
  constructor(private clientes: Cliente[] = []) {}

  async listar(consulta: ConsultaPagina, filtros: FiltrosClientes): Promise<Pagina<Cliente>> {
    this.ultimosFiltros = filtros;
    const texto = filtros.q?.toLowerCase();
    const filtrados = this.clientes.filter(
      (c) =>
        (filtros.activo === undefined || c.activo === filtros.activo) &&
        (!filtros.tipoIdentificacion || c.tipoIdentificacion === filtros.tipoIdentificacion) &&
        (!texto || c.razonSocial.toLowerCase().includes(texto) || c.identificacion.includes(texto)),
    );
    const inicio = consulta.page * consulta.limit;
    return {
      items: filtrados.slice(inicio, inicio + consulta.limit),
      page: consulta.page,
      limit: consulta.limit,
      total: filtrados.length,
      totalPages: Math.ceil(filtrados.length / consulta.limit),
    };
  }

  async crear(datos: DatosCliente): Promise<void> {
    if (this.clientes.some((c) => c.identificacion === datos.identificacion.trim())) {
      throw new ErrorApi(ESTADO_CONFLICTO, CODIGO_CLIENTE_DUPLICADO, 'Ya existe un cliente con esa identificación');
    }
    this.creados.push(datos);
    this.clientes = [...this.clientes, crearCliente(`n${this.clientes.length + 1}`, this.convertir(datos))];
  }

  async actualizar(id: string, datos: DatosCliente): Promise<void> {
    // La identificaci�n no cambia al editar, como en la API.
    this.clientes = this.clientes.map((c) => (c.id === id ? { ...c, ...this.convertir(datos), identificacion: c.identificacion } : c));
  }

  async cambiarEstado(id: string, activo: boolean): Promise<void> {
    this.estados.push({ id, activo });
    this.clientes = this.clientes.map((c) => (c.id === id ? { ...c, activo } : c));
  }

  private convertir(datos: DatosCliente): Partial<Cliente> {
    return {
      tipoIdentificacion: datos.tipoIdentificacion,
      identificacion: datos.identificacion.trim(),
      razonSocial: datos.razonSocial.trim(),
      correo: vaciarANulo(datos.correo),
      direccion: vaciarANulo(datos.direccion),
      telefono: vaciarANulo(datos.telefono),
    };
  }
}

export class ShellEnMemoria implements Shell {
  readonly navegaciones: string[] = [];
  readonly migas: (readonly { label: string }[])[] = [];
  constructor(private readonly permisos: readonly string[] | null = null) {}
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return this.permisos;
  }
  navegar(ruta: string): void {
    this.navegaciones.push(ruta);
  }
  ponerMigas(migas: readonly { label: string }[]): void {
    this.migas.push(migas);
  }
}
