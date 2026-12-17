import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import type { BorradorNotaCredito } from '../../dominio/nota-credito/interfaces/borrador-nota-credito';

export interface SolicitudNotaCredito {
  readonly emisor: EmpresaEmisora;
  readonly puntoVenta: PuntoVenta;
  readonly borrador: BorradorNotaCredito;
}
