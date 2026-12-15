import type { ConfiguracionMicro } from './interfaces/configuracion-micro';
const ARCHIVO = 'config.json';
let promesa: Promise<ConfiguracionMicro> | undefined;

export function obtenerConfiguracion(): Promise<ConfiguracionMicro> {
  promesa ??= fetch(new URL(ARCHIVO, import.meta.url), { cache: 'no-store' })
    .then((respuesta) => {
      if (!respuesta.ok) {
        throw new Error(`No se pudo leer ${ARCHIVO} del micro administracion-accesos.`);
      }
      return respuesta.json() as Promise<ConfiguracionMicro>;
    })
    .catch((error: unknown) => {
      promesa = undefined;
      throw error;
    });
  return promesa;
}
