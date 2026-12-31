/** La empresa de la plataforma que factura los planes, con los datos que van en la factura. */
export interface EmisorPlanes {
  readonly ruc: string;
  readonly razonSocial: string;
  readonly nombreComercial: string | null;
  readonly direccionMatriz: string;
  readonly obligadoContabilidad: boolean;
  readonly contribuyenteEspecial: boolean;
  readonly numeroContribuyenteEspecial: string | null;
  readonly esGranContribuyente: boolean;
  readonly numeroResolucionGranContribuyente: string | null;
  readonly agenteRetencion: string | null;
  readonly regimenRimpe: string | null;
  readonly ambiente: string;
  readonly establecimiento: string;
  readonly puntoEmision: string;
}
