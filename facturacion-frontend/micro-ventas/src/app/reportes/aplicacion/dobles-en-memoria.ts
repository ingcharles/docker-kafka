// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// cortan por página y límite como lo hace el servidor.
import type { ConsultaPagina, ElementoCatalogo, Pagina } from '@facturacion-frontend/comun';
import type { DefinicionReporte } from '../dominio/reporte/interfaces/definicion-reporte';
import type { FiltrosReporte } from '../dominio/reporte/interfaces/filtros-reporte';
import type { CatalogoTiposComprobante } from './interfaces/catalogo-tipos-comprobante';
import type { FilaReporte } from './tipos/fila-reporte';
import type { LecturaReportes } from './interfaces/lectura-reportes';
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

export class ReportesEnMemoria implements LecturaReportes {
  readonly consultas: { reporte: string; filtros: FiltrosReporte; consulta: ConsultaPagina }[] = [];
  constructor(private readonly filas: readonly FilaReporte[] = []) {}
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
