// Configuración del micro en tiempo de ejecución (factor III): config.json junto a su main.js.
// Se resuelve contra la URL del propio bundle, así funciona servido desde cualquier origen.
// En el contenedor se genera desde variables de entorno al arrancar (despliegue/40-configuracion.sh).
export interface ConfiguracionMicro {
  /** API de comprobantes-service: comprobantes, XML, RIDE, reenvío de correo y anulación. */
  apiUrl: string;
  /** API del orquestador: la saga de cada comprobante y su reintento. */
  apiSagasUrl: string;
  /** API de sri-conector-service: el envío al SRI y reabrir la consulta de autorización. */
  apiSriUrl: string;
  /** API de notificacion-service: el estado del correo. */
  apiNotificacionesUrl: string;
}
