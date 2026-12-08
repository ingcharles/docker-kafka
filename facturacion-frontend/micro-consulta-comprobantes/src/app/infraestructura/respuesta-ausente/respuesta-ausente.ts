import { ErrorApi } from '@facturacion-frontend/comun';

const ESTADO_NO_ENCONTRADO = 404;

/** Un 404 significa "todavía no existe" (el comprobante, la saga, el envío o el correo): se devuelve null; otro error sigue. */
export async function obtenerONulo<T>(pedir: () => Promise<T>): Promise<T | null> {
  try {
    return await pedir();
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === ESTADO_NO_ENCONTRADO) {
      return null;
    }
    throw error;
  }
}
