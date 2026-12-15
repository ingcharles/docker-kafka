/** Empresa a la que pertenece el usuario y su rol allí. */
export interface EmpresaSesion {
  ruc: string;
  rol: string;
  /** Razón social para mostrarla junto al RUC; falta si la API aún no la conoce. */
  razonSocial?: string;
}
