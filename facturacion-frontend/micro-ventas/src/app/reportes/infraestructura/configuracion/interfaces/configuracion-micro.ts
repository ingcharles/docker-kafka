// Configuración del micro en tiempo de ejecución (factor III): config.json junto a su main.js.
// Se resuelve contra la URL del propio bundle, así funciona servido desde cualquier origen.
// En el contenedor se genera desde variables de entorno al arrancar (despliegue/40-configuracion.sh).
export interface ConfiguracionMicro {
  /** comprobantes-service: los reportes de ventas, impuestos y retenciones. */
  apiUrl: string;
  /** inventario-service: valoración, movimientos y salidas. */
  apiInventarioUrl: string;
  /** firma-electronica-service: los establecimientos y puntos de emisión de la empresa. */
  apiEmpresasUrl: string;
}
