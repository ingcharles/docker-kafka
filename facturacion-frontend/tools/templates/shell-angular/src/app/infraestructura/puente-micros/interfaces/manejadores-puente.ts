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
