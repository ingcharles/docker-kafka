// Configuración del micro en tiempo de ejecución (factor III): config.json junto a su main.js.
// Se resuelve contra la URL del propio bundle, así funciona servido desde cualquier origen.
// En el contenedor se genera desde variables de entorno al arrancar (despliegue/40-configuracion.sh).
export interface ConfiguracionMicro {
  /** API de notificacion-service: las plantillas de correo. */
  apiNotificacionesUrl: string;
  /** API de comprobantes-service: el catálogo de tipos de comprobante. */
  apiCatalogosUrl: string;
}
