// Error de una API tal como lo ve el usuario: código del catálogo y texto, nunca un stack.
export const ESTADO_SIN_CONEXION = 0;
export const ESTADO_NO_AUTORIZADO = 401;
const ESTADO_SIN_PERMISO = 403;
const MENSAJE_SIN_CONEXION = 'No se pudo conectar con el servidor.';
const MENSAJE_GENERICO = 'Ocurrió un error inesperado. Inténtalo de nuevo.';

export class ErrorApi extends Error {
  constructor(
    readonly estado: number,
    readonly codigo: string | undefined,
    mensaje: string,
    readonly detalles: readonly string[] = [],
  ) {
    super(mensaje);
    this.name = 'ErrorApi';
  }

  esNoAutorizado(): boolean {
    return this.estado === ESTADO_NO_AUTORIZADO;
  }

  esSinPermiso(): boolean {
    return this.estado === ESTADO_SIN_PERMISO;
  }
}

/** Arma el error desde la respuesta. Acepta `{ codigo, mensaje }` o `{ code, message }`, y `details`/`detalles`. */
export function crearErrorApi(estado: number, cuerpo: unknown): ErrorApi {
  if (estado === ESTADO_SIN_CONEXION) {
    return new ErrorApi(estado, undefined, MENSAJE_SIN_CONEXION);
  }
  const datos = typeof cuerpo === 'object' && cuerpo !== null ? (cuerpo as Record<string, unknown>) : {};
  const codigo = leerTexto(datos['codigo'] ?? datos['code']);
  const mensaje = leerTexto(datos['mensaje'] ?? datos['message']) ?? MENSAJE_GENERICO;
  return new ErrorApi(estado, codigo, mensaje, leerTextos(datos['detalles'] ?? datos['details']));
}

/** Texto para mostrar de cualquier error: el de la API con su código (para soporte) o uno genérico. */
export function obtenerMensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi) {
    const texto = error.detalles.length > 0 ? `${error.message}: ${error.detalles.map(simplificarDetalle).join('; ')}` : error.message;
    return error.codigo ? `${texto} (${error.codigo})` : texto;
  }
  return MENSAJE_GENERICO;
}

/** La API informa `metodo.request.campo: motivo`; a la persona le sirve el campo y el motivo. */
function simplificarDetalle(detalle: string): string {
  return detalle.replace(/^[\w.]*\./, '');
}

function leerTexto(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim() !== '' ? valor : undefined;
}

function leerTextos(valor: unknown): string[] {
  return Array.isArray(valor) ? valor.filter((v): v is string => typeof v === 'string') : [];
}
