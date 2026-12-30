import type { Apariencia } from './apariencia';

/** El color y el logo con los que una empresa quiere ver la aplicación. */
export interface FuenteApariencia {
  /** `null` si no se pudo leer. */
  obtener(ruc: string, tokenEmpresa: string): Promise<Apariencia | null>;
}
