import type { ManejadoresPuente } from './interfaces/manejadores-puente';
import type { Respuesta } from './tipos/respuesta';
const NOMBRE_VALIDO = /^[\w-]+$/;
const RUTA_VALIDA = /^([\w-]+(\/[\w-]+)*)?$/;

export function iniciarPuente(manejadores: ManejadoresPuente): () => void {
  const alPedirToken = (e: Event): void => {
    const detalle = (e as Respuesta<string | null>).detail;
    if (typeof detalle?.respond === 'function') {
      detalle.respond(manejadores.obtenerToken());
    }
  };
  const alPedirPermisos = (e: Event): void => {
    const detalle = (e as Respuesta<readonly string[]>).detail;
    if (typeof detalle?.respond === 'function') {
      detalle.respond([...manejadores.obtenerPermisos()]);
    }
  };
  const alNavegar = (e: Event): void => {
    const detalle = (e as CustomEvent<{ mfe?: unknown; path?: unknown }>).detail;
    if (typeof detalle?.mfe === 'string' && typeof detalle.path === 'string' && NOMBRE_VALIDO.test(detalle.mfe) && RUTA_VALIDA.test(detalle.path)) {
      manejadores.navegar(detalle.mfe, detalle.path);
    }
  };
  const alNoAutorizado = (): void => manejadores.cerrarSesion();

  const escuchas: [string, (e: Event) => void][] = [
    ['mfe:token-request', alPedirToken],
    ['mfe:permissions-request', alPedirPermisos],
    ['mfe:navigate', alNavegar],
    ['mfe:unauthorized', alNoAutorizado],
  ];
  escuchas.forEach(([evento, escucha]) => window.addEventListener(evento, escucha));
  return () => escuchas.forEach(([evento, escucha]) => window.removeEventListener(evento, escucha));
}
