// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// cortan por página y límite como lo hace el servidor.
import type { CatalogoAgrupaciones } from './interfaces/catalogo-agrupaciones';
import type { ConsultaPagina, ElementoCatalogo, Pagina } from '@facturacion-frontend/comun';
import type { DefinicionReporte } from '../dominio/reporte/interfaces/definicion-reporte';
import type { FiltrosReporte } from '../dominio/reporte/interfaces/filtros-reporte';
import type { Establecimiento } from '../dominio/sede/interfaces/establecimiento';
import type { PuntoEmision } from '../dominio/sede/interfaces/punto-emision';
import type { CatalogoTiposComprobante } from './interfaces/catalogo-tipos-comprobante';
import type { LecturaSedes } from './interfaces/lectura-sedes';
import type { FilaReporte } from './tipos/fila-reporte';
import type { LecturaReportes } from './interfaces/lectura-reportes';
import type { Shell } from './interfaces/shell';
import type { LecturaTablero } from './interfaces/lectura-tablero';
import type { Tablero } from '../dominio/tablero/interfaces/tablero';
import type { Agrupacion } from '../dominio/reporte/tipos/agrupacion';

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

export class CatalogoAgrupacionesEnMemoria implements CatalogoAgrupaciones {
  constructor(private readonly elementos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.elementos;
  }
}

export class ReportesEnMemoria implements LecturaReportes {
  readonly consultas: { reporte: string; filtros: FiltrosReporte; consulta: ConsultaPagina }[] = [];
  constructor(private readonly filas: readonly FilaReporte[] = [], private readonly total: number | null = null) {}
  async obtenerTotal(definicion: DefinicionReporte): Promise<number | null> {
    return definicion.etiquetaTotal === undefined ? null : this.total;
  }
  async listar(definicion: DefinicionReporte, filtros: FiltrosReporte, consulta: ConsultaPagina): Promise<Pagina<FilaReporte>> {
    this.consultas.push({ reporte: definicion.id, filtros, consulta });
    return cortar(this.filas, consulta);
  }
}

export class CatalogoTiposComprobanteEnMemoria implements CatalogoTiposComprobante {
  constructor(private readonly tipos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.tipos;
  }
}

export class SedesEnMemoria implements LecturaSedes {
  falla: Error | null = null;
  readonly puntosPedidos: string[] = [];
  constructor(
    private readonly establecimientos: readonly Establecimiento[] = [],
    private readonly puntos: Readonly<Record<string, readonly PuntoEmision[]>> = {},
  ) {}
  async listarEstablecimientos(): Promise<readonly Establecimiento[]> {
    if (this.falla) {
      throw this.falla;
    }
    return this.establecimientos;
  }
  async listarPuntos(establecimientoId: string): Promise<readonly PuntoEmision[]> {
    this.puntosPedidos.push(establecimientoId);
    if (this.falla) {
      throw this.falla;
    }
    return this.puntos[establecimientoId] ?? [];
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

export class TableroEnMemoria implements LecturaTablero {
  readonly consultas: [string, string, Agrupacion][] = [];
  constructor(private readonly falla?: Error) {}
  async obtener(desde: string, hasta: string, agrupar: Agrupacion): Promise<Tablero> {
    this.consultas.push([desde, hasta, agrupar]);
    if (this.falla) {
      throw this.falla;
    }
    const resumen = { total: 0, autorizados: 0, rechazados: 0, pendientes: 0, anulados: 0 };
    return { resumen, ventaNetaAnterior: 0, ventas: [], clientes: [], items: [], formasPago: [], observados: [], totalObservados: 0 };
  }
}
