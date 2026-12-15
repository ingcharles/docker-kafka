import type { RegimenRimpe } from '../tipos/regimen-rimpe';
import type { Ambiente } from '../tipos/ambiente';

export interface Empresa {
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
  /** Anexo 21: número de resolución de agente de retención, sin ceros a la izquierda; null si no lo es. */
  readonly agenteRetencion: string | null;
  readonly regimenRimpe: RegimenRimpe | null;
  readonly ambiente: Ambiente;
  readonly establecimientoDefecto: string;
  readonly puntoEmisionDefecto: string;
  readonly activo: boolean;
  /** La empresa tiene un logo guardado: solo entonces se consulta `GET …/logo` (sin logo la API responde 404). */
  readonly tieneLogo: boolean;
}
