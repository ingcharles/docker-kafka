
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
  /** Código del catálogo `regimen_rimpe`; null si no es RIMPE. */
  readonly regimenRimpe: string | null;
  /** Código del catálogo `ambiente`. */
  readonly ambiente: string;
  readonly establecimientoDefecto: string;
  readonly puntoEmisionDefecto: string;
  readonly activo: boolean;
  /** Del logo guardado solo se muestran su tipo y tamaño: vienen con la empresa, sin descargar la imagen. */
  readonly tieneLogo: boolean;
  readonly logoTipo: string | null;
  readonly logoTamano: number | null;
}
