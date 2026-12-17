import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import type { BorradorNotaDebito } from '../../dominio/nota-debito/interfaces/borrador-nota-debito';

export interface SolicitudNotaDebito {
  readonly emisor: EmpresaEmisora;
  readonly puntoVenta: PuntoVenta;
  readonly borrador: BorradorNotaDebito;
}
