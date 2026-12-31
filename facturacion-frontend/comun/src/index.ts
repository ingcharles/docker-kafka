// Punto de entrada de la librería compartida. Solo TypeScript sin framework: la usan el shell y todos los micros.
export { crearErrorApi, ErrorApi, ESTADO_SIN_CONEXION, ESTADO_NO_AUTORIZADO, obtenerMensajeDeError } from './error-api';
export { crearTraceparent } from './trazas';
export { puede, PERMISO_TOTAL } from './permisos';
export { describirPaso } from './nombres-saga';
export type { NombresSaga } from './interfaces/nombres-saga';
export { armarNumeroDesdeClaveAcceso } from './numero-comprobante';
export { buscarPredeterminado, convertirAElementosCatalogo, copiarPredeterminado, obtenerTextoCatalogo } from './catalogo';
export type { ElementoCatalogo } from './interfaces/elemento-catalogo';
export type { FilaCatalogo } from './tipos/fila-catalogo';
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
export { ROL } from './roles';
export { ANCHO_TICKET_POR_DEFECTO_MM, CABECERA_ANCHO_TICKET, leerAnchoTicket, tieneTicket } from './ticket';
