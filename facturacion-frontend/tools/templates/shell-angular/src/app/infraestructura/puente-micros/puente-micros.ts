// Puente shell ↔ micros por eventos del navegador: los micros no dependen del framework del shell.
// Los nombres de los eventos son el contrato público (references/contrato.md):
//   mfe:token-request        { respond(token) }        el micro pide el token (solo el shell lo guarda)
//   mfe:permissions-request  { respond(permisos) }     el micro pide los permisos para ocultar acciones
//   mfe:navigate             { mfe, path }             el micro pide ir a /<mfe>/<path>
//   mfe:unauthorized                                   la API respondió 401 al micro: cerrar sesión
export interface ManejadoresPuente {
  obtenerToken(): string | null;
  obtenerPermisos(): readonly string[];
  navegar(micro: string, ruta: string): void;
  cerrarSesion(): void;
}

const NOMBRE_VALIDO = /^[\w-]+$/;
const RUTA_VALIDA = /^([\w-]+(\/[\w-]+)*)?$/;

type Respuesta<T> = CustomEvent<{ respond?: (valor: T) => void }>;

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
