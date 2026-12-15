// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// cortan por página y límite como lo hace el servidor.
import type { ConsultaPagina, ElementoCatalogo, Pagina } from '@facturacion-frontend/comun';
import type { DatosPlantilla } from '../dominio/plantilla/interfaces/datos-plantilla';
import type { Plantilla } from '../dominio/plantilla/interfaces/plantilla';
import type { TipoPlantilla } from '../dominio/plantilla/tipos/tipo-plantilla';
import type { VariablePlantilla } from '../dominio/plantilla/interfaces/variable-plantilla';
import type { VersionPlantilla } from '../dominio/plantilla/interfaces/version-plantilla';
import type { VistaPrevia } from '../dominio/plantilla/interfaces/vista-previa';
import type { CatalogoTiposComprobante } from './interfaces/catalogo-tipos-comprobante';
import type { EscrituraPlantillas } from './interfaces/escritura-plantillas';
import type { LecturaPlantillas } from './interfaces/lectura-plantillas';
import type { Shell } from './interfaces/shell';

export class CatalogoTiposComprobanteEnMemoria implements CatalogoTiposComprobante {
  constructor(private readonly tipos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.tipos;
  }
}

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

const FECHA = '2026-12-08T10:00:00Z';

export function crearPlantilla(tipo: TipoPlantilla, version = 1): Plantilla {
  return {
    id: `pl-${tipo}`, tipoComprobante: tipo, asunto: `Asunto ${tipo}`, cuerpoHtml: '<p>{{numero}}</p>', cuerpoTexto: '',
    activa: true, version, creadoEn: FECHA, actualizadoEn: FECHA,
  };
}

/** Un solo doble para los dos puertos: así la vista previa y el guardado ven las mismas plantillas. */
export class PlantillasEnMemoria implements LecturaPlantillas, EscrituraPlantillas {
  readonly guardadas: { tipo: TipoPlantilla; datos: DatosPlantilla }[] = [];
  readonly eliminadas: TipoPlantilla[] = [];
  readonly historial = new Map<TipoPlantilla, VersionPlantilla[]>();
  /** Si se indica, la vista previa falla con este error (como la API con una variable desconocida). */
  errorVistaPrevia: unknown;

  constructor(
    private plantillas: Plantilla[] = [],
    private readonly variables: readonly VariablePlantilla[] = [],
  ) {}

  async listar(consulta: ConsultaPagina): Promise<Pagina<Plantilla>> {
    return cortar(this.plantillas, consulta);
  }

  async obtener(tipo: TipoPlantilla): Promise<Plantilla | null> {
    return this.plantillas.find((plantilla) => plantilla.tipoComprobante === tipo) ?? null;
  }

  async obtenerPorDefecto(tipo: TipoPlantilla): Promise<DatosPlantilla> {
    return { asunto: `Por defecto ${tipo}`, cuerpoHtml: '<p>{{logo}}</p>', cuerpoTexto: 'Texto', activa: true };
  }

  async listarHistorial(tipo: TipoPlantilla, consulta: ConsultaPagina): Promise<Pagina<VersionPlantilla>> {
    return cortar(this.historial.get(tipo) ?? [], consulta);
  }

  async listarVariables(): Promise<readonly VariablePlantilla[]> {
    return this.variables;
  }

  async armarVistaPrevia(_tipo: TipoPlantilla, datos: DatosPlantilla): Promise<VistaPrevia> {
    if (this.errorVistaPrevia) {
      throw this.errorVistaPrevia;
    }
    return { asunto: datos.asunto, html: datos.cuerpoHtml, texto: datos.cuerpoTexto, tieneLogo: false };
  }

  async guardar(tipo: TipoPlantilla, datos: DatosPlantilla): Promise<void> {
    this.guardadas.push({ tipo, datos });
    const actual = this.plantillas.find((plantilla) => plantilla.tipoComprobante === tipo);
    const nueva = { ...crearPlantilla(tipo, (actual?.version ?? 0) + 1), ...datos };
    this.plantillas = actual
      ? this.plantillas.map((plantilla) => (plantilla.tipoComprobante === tipo ? nueva : plantilla))
      : [...this.plantillas, nueva];
  }

  async eliminar(tipo: TipoPlantilla): Promise<void> {
    this.eliminadas.push(tipo);
    this.plantillas = this.plantillas.filter((plantilla) => plantilla.tipoComprobante !== tipo);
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
