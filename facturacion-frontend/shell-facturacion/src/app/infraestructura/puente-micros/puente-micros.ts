// Puente shell ↔ micros por eventos del navegador: los micros no dependen del framework del shell.
// Los nombres de los eventos son el contrato público (references/contrato.md):
//   mfe:token-request        { respond(token) }        el micro pide el token (solo el shell lo guarda)
//   mfe:company-request      { respond({ ruc, token } | null) }  el micro pide la empresa activa y su token para operarla
//   mfe:permissions-request  { respond(permisos) }     el micro pide los permisos para ocultar acciones
//   mfe:navigate             { mfe, path }             el micro pide ir a /<mfe>/<path>
//   mfe:unauthorized                                   la API respondió 401 al micro: cerrar sesión
//   mfe:profile-updated       { nombre }                 el micro de la cuenta cambió el nombre de la persona: el shell lo muestra
export interface ManejadoresPuente {
  obtenerToken(): string | null;
  obtenerPermisos(): readonly string[];
  obtenerEmpresa(): Promise<{ ruc: string; token: string } | null>;
  navegar(micro: string, ruta: string): void;
  cerrarSesion(): void;
  actualizarNombreUsuario(nombre: unknown): void;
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

  const escuchas: [string, (e: Event) => void][] = [
    ['mfe:token-request', alPedirToken],
    ['mfe:company-request', alPedirEmpresa],
    ['mfe:permissions-request', alPedirPermisos],
    ['mfe:navigate', alNavegar],
    ['mfe:unauthorized', alNoAutorizado],
    ['mfe:profile-updated', alActualizarPerfil],
  ];
  escuchas.forEach(([evento, escucha]) => window.addEventListener(evento, escucha));
  return () => escuchas.forEach(([evento, escucha]) => window.removeEventListener(evento, escucha));
}
