/** RUC de la empresa activa que eligió el shell; null fuera del shell. */
export interface EmpresaActiva {
  obtenerRuc(): Promise<string | null>;
}
