import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import type { BorradorGuiaRemision } from '../../dominio/guia-remision/interfaces/borrador-guia-remision';

export interface SolicitudGuiaRemision {
  readonly emisor: EmpresaEmisora;
  readonly puntoVenta: PuntoVenta;
  readonly borrador: BorradorGuiaRemision;
}
