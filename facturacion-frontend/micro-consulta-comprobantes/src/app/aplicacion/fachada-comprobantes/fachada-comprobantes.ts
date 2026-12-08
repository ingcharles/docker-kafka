import { Injectable, inject } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import { elegirEtapaXml, type FiltrosComprobantes, type ResumenComprobante } from '../../dominio/comprobante/comprobante';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { type Archivo, DESCARGA_COMPROBANTES, LECTURA_COMPROBANTES } from '../puertos';

const ORDEN = 'fechaEmision,desc';
export const RUTA_LISTADO = 'comprobantes';

// Caso de uso "consultar comprobantes": listado con filtros (los filtra la API), descargas y abrir el detalle.
@Injectable()
export class FachadaComprobantes extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_COMPROBANTES);
  private readonly descarga = inject(DESCARGA_COMPROBANTES);

  readonly comprobantes = new FachadaListadoPaginado<ResumenComprobante, FiltrosComprobantes>(
    (consulta, filtros) => this.lectura.listar(consulta, filtros),
    {},
    { orden: ORDEN },
  );

  cargar(): Promise<void> {
    return this.comprobantes.cargar(0);
  }

  filtrar(filtros: FiltrosComprobantes): Promise<void> {
    return this.comprobantes.aplicarFiltros(filtros);
  }

  abrir(comprobante: ResumenComprobante): void {
    this.shell.navegar(`${RUTA_LISTADO}/${comprobante.id}`);
  }

  /** El XML más avanzado que tenga (autorizado o generado). null si falló: el motivo queda en errorAccion. */
  descargarXml(comprobante: ResumenComprobante): Promise<Archivo | null> {
    return this.descargar(() => this.descarga.descargarXml(comprobante.id, elegirEtapaXml(comprobante)));
  }

  descargarRide(comprobante: ResumenComprobante): Promise<Archivo | null> {
    return this.descargar(() => this.descarga.descargarRide(comprobante.id));
  }

  private async descargar(obtener: () => Promise<Archivo>): Promise<Archivo | null> {
    this.limpiarMensajes();
    try {
      return await obtener();
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
      return null;
    }
  }
}
