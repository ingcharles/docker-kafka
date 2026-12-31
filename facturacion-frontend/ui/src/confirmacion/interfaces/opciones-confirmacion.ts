export interface OpcionesConfirmacion {
  mensaje: string;
  titulo?: string;
  etiquetaConfirmar?: string;
  etiquetaCancelar?: string;
  /** Acción destructiva (revocar, borrar, salir): el botón de confirmar se pinta de alerta y el foco queda en cancelar. */
  peligro?: boolean;
  /** Se puede mover arrastrando el título; por defecto sí. */
  arrastrable?: boolean;
}
