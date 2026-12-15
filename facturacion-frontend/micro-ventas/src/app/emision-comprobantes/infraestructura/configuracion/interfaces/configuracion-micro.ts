// Configuración del micro en tiempo de ejecución (factor III): config.json junto a su main.js.
// Se resuelve contra la URL del propio bundle, así funciona servido desde cualquier origen.
// En el contenedor se genera desde variables de entorno al arrancar (despliegue/40-configuracion.sh).
export interface ConfiguracionMicro {
  /** API de comprobantes-service: emisión, clientes y catálogos del SRI. */
  apiUrl: string;
  /** API de firma-electronica-service: la empresa emisora y sus puntos de venta. */
  apiEmpresasUrl: string;
  /** API de inventario-service: los ítems que se venden. */
  apiInventarioUrl: string;
}
