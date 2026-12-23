/** Lo mínimo para dar de alta una empresa; lo demás (régimen, retenciones, logo, certificado) lo completa su administrador en «Mi empresa». */
export interface NuevaEmpresa {
  readonly ruc: string;
  readonly razonSocial: string;
  readonly nombreComercial: string;
  readonly direccionMatriz: string;
  readonly obligadoContabilidad: boolean;
  /** Código del ambiente del SRI (catálogo `ambiente`). */
  readonly ambiente: string;
}
