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
  const alPedirEmpresa = (e: Event): void => {
    const detalle = (e as Respuesta<{ ruc: string; token: string } | null>).detail;
    if (typeof detalle?.respond === 'function') {
      const responder = detalle.respond;
      // Si la API falla el micro recibe null y lo muestra como "sin empresa"; el error real lo atiende el shell.
      manejadores.obtenerEmpresa().then(responder, () => responder(null));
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
  const alActualizarPerfil = (e: Event): void => manejadores.actualizarNombreUsuario((e as CustomEvent<{ nombre?: unknown }>).detail?.nombre);

  const alCrearEmpresa = (e: Event): void => manejadores.recargarEmpresas((e as CustomEvent<{ ruc?: unknown }>).detail?.ruc);
  const alCambiarApariencia = (): void => manejadores.actualizarApariencia();

  const escuchas: [string, (e: Event) => void][] = [
    ['mfe:token-request', alPedirToken],
    ['mfe:company-request', alPedirEmpresa],
    ['mfe:permissions-request', alPedirPermisos],
    ['mfe:navigate', alNavegar],
    ['mfe:unauthorized', alNoAutorizado],
    ['mfe:profile-updated', alActualizarPerfil],
    ['mfe:company-created', alCrearEmpresa],
    ['mfe:appearance-changed', alCambiarApariencia],
  ];
  escuchas.forEach(([evento, escucha]) => window.addEventListener(evento, escucha));
  return () => escuchas.forEach(([evento, escucha]) => window.removeEventListener(evento, escucha));
}
