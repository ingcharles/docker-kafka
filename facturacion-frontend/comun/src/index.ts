// Punto de entrada de la librería compartida. Solo TypeScript sin framework: la usan el shell y todos los micros.
export { crearErrorApi, ErrorApi, ESTADO_SIN_CONEXION, ESTADO_NO_AUTORIZADO, obtenerMensajeDeError } from './error-api';
export { crearTraceparent } from './trazas';
export { puede, PERMISO_TOTAL } from './permisos';
export { convertirAElementosCatalogo, obtenerTextoCatalogo } from './catalogo';
export type { ElementoCatalogo, FilaCatalogo } from './catalogo';
export {
  DECIMALES_DINERO,
  formatearDinero,
  formatearFecha,
  formatearFechaHora,
  IDIOMA_ECUADOR,
  MONEDA_ECUADOR,
  obtenerHoyEcuador,
  redondearDinero,
  ZONA_HORARIA_ECUADOR,
} from './formato-ecuador';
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
export type { ColumnaCsv, ConsultaPagina, ObtenerPagina, OpcionesRecorrido, Pagina } from './paginacion';
export {
  CARACTERES_ESPECIALES,
  esPrevisible,
  evaluarFortaleza,
  LONGITUD_MAXIMA_CONTRASENA,
  LONGITUD_MINIMA_CONTRASENA,
  LONGITUD_RECOMENDADA_CONTRASENA,
} from './fortaleza-contrasena';
export type { FortalezaContrasena, NivelFortaleza, RequisitoContrasena } from './fortaleza-contrasena';
export {
  armarErrorLongitud,
  ERROR_CONSUMIDOR_FINAL,
  ERROR_IDENTIFICACION_VACIA,
  ERROR_NUMERO_CONSUMIDOR_FINAL,
  ERROR_TIPO_IDENTIFICACION,
  esConsumidorFinal,
  IDENTIFICACION_CONSUMIDOR_FINAL,
  RAZON_SOCIAL_CONSUMIDOR_FINAL,
  TIPO_CEDULA,
  TIPO_CONSUMIDOR_FINAL,
  TIPO_IDENTIFICACION_EXTERIOR,
  TIPO_PASAPORTE,
  TIPO_RUC,
  validarIdentificacion,
} from './identificacion';
