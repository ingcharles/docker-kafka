// Configuración del micro en tiempo de ejecución (factor III): config.json junto a su main.js.
// Se resuelve contra la URL del propio bundle, así funciona servido desde cualquier origen.
// En el contenedor se genera desde variables de entorno al arrancar (despliegue/40-configuracion.sh).
export interface ConfiguracionMicro {
  /** identidad-service: sesión, token de plataforma, roles y menú. */
  apiUrl: string;
  /** comprobantes-service: catálogos del SRI (`.../catalogos`). Las suscripciones son su recurso hermano. */
  apiCatalogosUrl: string;
  /** firma-electronica-service: ahí se da de alta la empresa. */
  apiEmpresasUrl: string;
}
