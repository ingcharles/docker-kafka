// Punto de entrada de la librería compartida. Solo TypeScript sin framework: la usan el shell y todos los micros.
export { crearErrorApi, ErrorApi, ESTADO_SIN_CONEXION, ESTADO_NO_AUTORIZADO, obtenerMensajeDeError } from './error-api';
export { crearTraceparent } from './trazas';
export { puede, PERMISO_TOTAL } from './permisos';
