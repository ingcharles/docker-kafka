import type { ElementoCatalogo } from './elemento-catalogo';

/** Los catálogos con los que se nombra lo que registra la saga: `paso_saga` y `estado_paso_saga`. */
export interface NombresSaga {
  readonly pasos: readonly ElementoCatalogo[];
  readonly estados: readonly ElementoCatalogo[];
}
