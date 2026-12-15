// Carga de micros en tiempo de ejecución a partir de /mfes.json.
// Los nombres de campo del manifiesto (label, tag, script…) son el contrato público con los micros.
export interface EntradaMicro {
  label: string;
  tag: string;
  /** Script del micro (Web Component suelto, sin compartir Angular). Se usa si no hay `remoteEntry`. */
  script?: string;
  /** remoteEntry.json de Native Federation: el micro comparte Angular con el shell y expone `./bootstrap`. */
  remoteEntry?: string;
  style?: string;
  /** URL del menu.json que publica el micro. */
  menu?: string;
  /** Permiso para ver el módulo (p. ej. "ventas:access"). Solo se usa sin API de menú, con un micro de un solo módulo. */
  permission?: string;
  /**
   * Módulos del menú (`modulo.codigo` en la base) cuyas pantallas dibuja este micro. Sin lista, el micro atiende al módulo que
   * se llama como él. Un micro puede agrupar varios módulos: el menú y los permisos no dependen de dónde esté el código.
   */
  modulos?: string[];
}
