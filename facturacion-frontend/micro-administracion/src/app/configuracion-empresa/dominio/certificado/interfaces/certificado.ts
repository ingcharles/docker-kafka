// Certificado de firma (.p12) y logo de la empresa. Dominio puro: valida lo que se sube antes de enviarlo.
export interface Certificado {
  readonly id: string;
  readonly alias: string;
  readonly huellaDigital: string;
  readonly fechaEmisionCertificado: string;
  readonly fechaExpiracionCertificado: string;
  readonly estado: string;
}
