export interface NuevaSuscripcion {
  readonly ruc: string;
  /** Vacío: la puede gastar cualquier establecimiento. */
  readonly establecimiento: string;
  readonly planCodigo: string;
  readonly compradorRazonSocial: string;
  readonly compradorDireccion: string;
  readonly compradorCorreo: string;
}
