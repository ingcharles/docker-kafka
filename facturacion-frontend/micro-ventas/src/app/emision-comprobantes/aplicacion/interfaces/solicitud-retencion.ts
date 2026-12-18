import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import type { BorradorRetencion } from '../../dominio/retencion/interfaces/borrador-retencion';

export interface SolicitudRetencion {
  readonly emisor: EmpresaEmisora;
  readonly puntoVenta: PuntoVenta;
  readonly borrador: BorradorRetencion;
}
