// Punto de entrada de la librería compartida. Solo TypeScript sin framework: la usan el shell y todos los micros.
export { crearErrorApi, ErrorApi, ESTADO_SIN_CONEXION, ESTADO_NO_AUTORIZADO, obtenerMensajeDeError } from './error-api';
export { crearTraceparent } from './trazas';
export { puede, PERMISO_TOTAL } from './permisos';
export {
  armarPaginaEnMemoria,
  armarParametros,
  convertirACsv,
  escaparValorCsv,
  LIMITE_MAXIMO,
  LIMITE_POR_DEFECTO,
  normalizarConsulta,
  PRIMERA_PAGINA,
  recorrerPaginas,
  resumirPagina,
} from './paginacion';
export type { ColumnaCsv } from './interfaces/columna-csv';
export type { ConsultaPagina } from './interfaces/consulta-pagina';
export type { ObtenerPagina } from './tipos/obtener-pagina';
export type { OpcionesRecorrido } from './interfaces/opciones-recorrido';
export type { Pagina } from './interfaces/pagina';
export {
  CARACTERES_ESPECIALES,
  esPrevisible,
  evaluarFortaleza,
  LONGITUD_MAXIMA_CONTRASENA,
  LONGITUD_MINIMA_CONTRASENA,
  LONGITUD_RECOMENDADA_CONTRASENA,
} from './fortaleza-contrasena';
export type { FortalezaContrasena } from './interfaces/fortaleza-contrasena';
export type { NivelFortaleza } from './tipos/nivel-fortaleza';
export type { RequisitoContrasena } from './interfaces/requisito-contrasena';
export { convertirAElementosCatalogo, obtenerTextoCatalogo } from './catalogo';
export type { ElementoCatalogo } from './interfaces/elemento-catalogo';
export type { FilaCatalogo } from './tipos/fila-catalogo';
