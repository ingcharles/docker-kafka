import type { ElementoCatalogo, NombresSaga } from '@facturacion-frontend/comun';

/** Los catálogos con los que se nombra el historial: pasos de la saga, envío al SRI y correo. */
export interface NombresHistorial extends NombresSaga {
  readonly estadosEnvio: readonly ElementoCatalogo[];
  readonly estadosCorreo: readonly ElementoCatalogo[];
}
