// Configuración del micro en tiempo de ejecución (factor III): config.json junto a su main.js.
// Se resuelve contra la URL del propio bundle, así funciona servido desde cualquier origen.
// En el contenedor se genera desde variables de entorno al arrancar (despliegue/40-configuracion.sh).
export interface ConfiguracionMicro {
  /** identidad-service: sesión, token de plataforma, roles y menú. */
  apiUrl: string;
  /** comprobantes-service: catálogos del SRI (`.../catalogos`). */
  apiCatalogosUrl: string;
}

const ARCHIVO = 'config.json';
let promesa: Promise<ConfiguracionMicro> | undefined;

export function obtenerConfiguracion(): Promise<ConfiguracionMicro> {
  promesa ??= fetch(new URL(ARCHIVO, import.meta.url), { cache: 'no-store' })
    .then((respuesta) => {
      if (!respuesta.ok) {
        throw new Error(`No se pudo leer ${ARCHIVO} del micro super-administracion.`);
      }
      return respuesta.json() as Promise<ConfiguracionMicro>;
    })
    .catch((error: unknown) => {
      promesa = undefined;
      throw error;
    });
  return promesa;
}
