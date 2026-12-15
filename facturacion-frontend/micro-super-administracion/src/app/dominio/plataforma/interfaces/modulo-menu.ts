/** Módulo del menú del shell: su icono y cuántas pantallas tiene. */
export interface ModuloMenu {
  codigo: string;
  etiqueta: string;
  orden: number;
  icono?: string | null;
  opciones: number;
}
