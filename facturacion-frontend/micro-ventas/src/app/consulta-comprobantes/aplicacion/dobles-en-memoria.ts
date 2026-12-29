// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato.
import type { CatalogosHistorial } from './interfaces/catalogos-historial';
import type { CatalogoEstadosComprobante } from './interfaces/catalogo-estados-comprobante';
import { ErrorApi, armarPaginaEnMemoria, type ConsultaPagina, type ElementoCatalogo, type Pagina } from '@facturacion-frontend/comun';
import type { CondicionAnulacion } from '../dominio/comprobante/interfaces/condicion-anulacion';
import type { DatosAnulacion } from '../dominio/comprobante/interfaces/datos-anulacion';
import type { DetalleComprobante } from '../dominio/comprobante/interfaces/detalle-comprobante';
import type { EtapaXml } from '../dominio/comprobante/tipos/etapa-xml';
import type { FiltrosComprobantes } from '../dominio/comprobante/interfaces/filtros-comprobantes';
import type { ResumenComprobante } from '../dominio/comprobante/interfaces/resumen-comprobante';
import type { Historial } from '../dominio/historial/interfaces/historial';
import type { AccionesComprobante } from './interfaces/acciones-comprobante';
import type { Archivo } from './interfaces/archivo';
import type { ArchivoTicket } from './interfaces/archivo-ticket';
import type { CatalogoTiposComprobante } from './interfaces/catalogo-tipos-comprobante';
import type { DescargaComprobantes } from './interfaces/descarga-comprobantes';
import type { LecturaComprobantes } from './interfaces/lectura-comprobantes';
import type { LecturaHistorial } from './interfaces/lectura-historial';
import type { Shell } from './interfaces/shell';

const ESTADO_CONFLICTO = 409;

export class CatalogoEstadosComprobanteEnMemoria implements CatalogoEstadosComprobante {
  constructor(private readonly elementos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.elementos;
  }
}

export class CatalogoTiposComprobanteEnMemoria implements CatalogoTiposComprobante {
  constructor(private readonly tipos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.tipos;
  }
}

export function crearComprobante(id: string, cambios: Partial<DetalleComprobante> = {}): DetalleComprobante {
  return {
    id, tipoComprobante: 'FACTURA', ambiente: 'PRUEBAS', establecimiento: '001', puntoEmision: '001', secuencial: `00000000${id}`,
    claveAcceso: `0812202601${id}`, fechaEmision: '2026-12-08T15:00:00Z', compradorTipoIdentificacion: '05',
    compradorIdentificacion: '1712345678', compradorRazonSocial: 'ANA PÉREZ', compradorCorreo: 'ana@example.com', importeTotal: 11.5,
    estado: 'AUTORIZADO', numeroAutorizacion: '0812', fechaAutorizacion: '2026-12-08T15:00:04Z', motivoRechazo: null, anuladoEn: null,
    motivoAnulacion: null, subtotalSinImpuestos: 10, totalDescuento: 0, compradorDireccion: null,
    detalles: [
      { id: `${id}-l1`, codigoPrincipal: 'TEC-1', descripcion: 'Teclado', cantidad: 1, precioUnitario: 10, descuento: 0, precioTotalSinImpuesto: 10, impuestos: [] },
    ],
    pagos: [{ formaPago: '01', total: 11.5, plazo: null, unidadTiempo: null }],
    camposAdicionales: [],
    ...cambios,
  };
}

/** Simula comprobantes-service: filtra, corta por página y cambia el estado al anular (409 si no está autorizado). */
export class ComprobantesEnMemoria implements LecturaComprobantes, DescargaComprobantes, AccionesComprobante {
  readonly llamadas: string[] = [];
  /** Correos fallidos que el reenvío masivo dice haber mandado a reenviar. */
  fallidos = 0;
  ultimosFiltros: FiltrosComprobantes = {};
  constructor(private comprobantes: DetalleComprobante[] = [crearComprobante('1'), crearComprobante('2', { estado: 'NO_AUTORIZADO' })]) {}

  async listar(consulta: ConsultaPagina, filtros: FiltrosComprobantes): Promise<Pagina<ResumenComprobante>> {
    this.ultimosFiltros = filtros;
    return armarPaginaEnMemoria(this.comprobantes.filter((c) => !filtros.estado || c.estado === filtros.estado), consulta);
  }

  async obtener(id: string): Promise<DetalleComprobante | null> {
    return this.comprobantes.find((c) => c.id === id) ?? null;
  }

  async descargarXml(id: string, etapa: EtapaXml): Promise<Archivo> {
    this.llamadas.push(`xml:${id}:${etapa}`);
    return { nombre: `${id}.xml`, tipo: 'application/xml', contenido: new Blob(['<factura/>']) };
  }

  async descargarRide(id: string): Promise<Archivo> {
    this.llamadas.push(`ride:${id}`);
    return { nombre: `${id}.pdf`, tipo: 'application/pdf', contenido: new Blob(['%PDF']) };
  }

  async descargarTicket(id: string): Promise<ArchivoTicket> {
    this.llamadas.push(`ticket:${id}`);
    return { nombre: `${id}.txt`, tipo: 'text/plain', contenido: new Blob(['TICKET']), anchoMm: 80 };
  }

  async reenviarCorreosFallidos(limite: number): Promise<number> {
    this.llamadas.push(`correos-fallidos:${limite}`);
    return this.fallidos;
  }

  async reenviarCorreo(id: string): Promise<void> {
    this.llamadas.push(`correo:${id}`);
  }

  condicionAnulacion: CondicionAnulacion = { permitida: true, motivo: null, fechaLimite: null, requiereAceptacion: false };

  async consultarAnulacion(): Promise<CondicionAnulacion> {
    return this.condicionAnulacion;
  }

  async anular(id: string, datos: DatosAnulacion): Promise<void> {
    const comprobante = await this.obtener(id);
    if (comprobante?.estado !== 'AUTORIZADO' && comprobante?.estado !== 'NOTIFICADO') {
      throw new ErrorApi(ESTADO_CONFLICTO, 'COMP-409', 'El comprobante no está autorizado por el SRI');
    }
    this.llamadas.push(`anular:${id}:${datos.motivo}`);
    this.comprobantes = this.comprobantes.map((c) => (c.id === id ? { ...c, estado: 'ANULADO', motivoAnulacion: datos.motivo } : c));
  }

  async reintentar(id: string): Promise<void> {
    this.llamadas.push(`reintentar:${id}`);
  }

  async reabrirConsulta(id: string): Promise<void> {
    this.llamadas.push(`reabrir:${id}`);
  }
}

export class HistorialEnMemoria implements LecturaHistorial {
  falla: unknown = null;
  constructor(private readonly historial: Historial = { saga: null, envio: null, notificacion: null }) {}
  async obtener(): Promise<Historial> {
    if (this.falla) {
      throw this.falla;
    }
    return this.historial;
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

export class CatalogosHistorialEnMemoria implements CatalogosHistorial {
  constructor(private readonly pasos: readonly ElementoCatalogo[] = []) {}

  async listarPasos(): Promise<readonly ElementoCatalogo[]> {
    return this.pasos;
  }

  async listarEstadosPaso(): Promise<readonly ElementoCatalogo[]> {
    return [];
  }

  async listarEstadosEnvio(): Promise<readonly ElementoCatalogo[]> {
    return [];
  }

  async listarEstadosCorreo(): Promise<readonly ElementoCatalogo[]> {
    return [];
  }
}
