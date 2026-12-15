import type { RegimenRimpe } from '../tipos/regimen-rimpe';

export interface EmpresaEmisora {
  readonly id: string;
  readonly ruc: string;
  readonly razonSocial: string;
  readonly nombreComercial: string | null;
  readonly direccionMatriz: string;
  readonly obligadoContabilidad: boolean;
  readonly contribuyenteEspecial: boolean;
  readonly numeroContribuyenteEspecial: string | null;
  readonly esGranContribuyente: boolean;
  readonly numeroResolucionGranContribuyente: string | null;
  /** Anexo 21: resolución de agente de retención; null si no lo es. */
  readonly agenteRetencion: string | null;
  /** Anexo 22: RIMPE o NEGOCIO_POPULAR; null si no es RIMPE. */
  readonly regimenRimpe: RegimenRimpe | null;
  /** PRUEBAS o PRODUCCION (Tabla 4). */
  readonly ambiente: string;
  readonly establecimientoDefecto: string;
  readonly puntoEmisionDefecto: string;
}
