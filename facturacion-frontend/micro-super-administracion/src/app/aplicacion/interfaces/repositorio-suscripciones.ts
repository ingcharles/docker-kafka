import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { EmisorPlanes } from '../../dominio/suscripciones/interfaces/emisor-planes';
import type { FiltroSuscripciones } from '../../dominio/suscripciones/interfaces/filtro-suscripciones';
import type { NuevaSuscripcion } from '../../dominio/suscripciones/interfaces/nueva-suscripcion';
import type { NuevoPago } from '../../dominio/suscripciones/interfaces/nuevo-pago';
import type { PagoSuscripcion } from '../../dominio/suscripciones/interfaces/pago-suscripcion';
import type { Suscripcion } from '../../dominio/suscripciones/interfaces/suscripcion';

/** Venta de planes (comprobantes-service). Solo responde con el token de super administrador de la plataforma. */
export interface RepositorioSuscripciones {
  listar(consulta: ConsultaPagina, filtros: FiltroSuscripciones): Promise<Pagina<Suscripcion>>;
  crear(datos: NuevaSuscripcion): Promise<void>;
  /** Los códigos de los establecimientos activos de la empresa. */
  listarEstablecimientos(ruc: string): Promise<readonly string[]>;
  registrarPago(id: string, pago: NuevoPago): Promise<void>;
  listarPagos(id: string): Promise<readonly PagoSuscripcion[]>;
  anular(id: string): Promise<void>;
  /** La empresa que factura los planes; null si no se ha configurado. */
  obtenerEmisor(): Promise<EmisorPlanes | null>;
  guardarEmisor(emisor: EmisorPlanes): Promise<void>;
}
