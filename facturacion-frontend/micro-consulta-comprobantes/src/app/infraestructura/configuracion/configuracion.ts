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

const ARCHIVO = 'config.json';
let promesa: Promise<ConfiguracionMicro> | undefined;

export function obtenerConfiguracion(): Promise<ConfiguracionMicro> {
  promesa ??= fetch(new URL(ARCHIVO, import.meta.url), { cache: 'no-store' })
    .then((respuesta) => {
      if (!respuesta.ok) {
        throw new Error(`No se pudo leer ${ARCHIVO} del micro consulta-comprobantes.`);
      }
      return respuesta.json() as Promise<ConfiguracionMicro>;
    })
    .catch((error: unknown) => {
      promesa = undefined;
      throw error;
    });
  return promesa;
}
