// Puente shell ↔ micros por eventos del navegador: los micros no dependen del framework del shell.
// Los nombres de los eventos son el contrato público (references/contrato.md):
//   mfe:token-request        { respond(token) }        el micro pide el token (solo el shell lo guarda)
//   mfe:company-request      { respond({ ruc, token } | null) }  el micro pide la empresa activa y su token para operarla
//   mfe:permissions-request  { respond(permisos) }     el micro pide los permisos para ocultar acciones
//   mfe:navigate             { mfe, path }             el micro pide ir a /<mfe>/<path>
//   mfe:unauthorized                                   la API respondió 401 al micro: cerrar sesión
//   mfe:company-created      { ruc }                    el micro de la cuenta dio de alta una empresa: el shell la recarga y la activa
//   mfe:profile-updated       { nombre }                 el micro de la cuenta cambió el nombre del usuario: el shell lo muestra
//   mfe:appearance-changed                             el micro cambió el color de la empresa: el shell lo vuelve a leer
export interface ManejadoresPuente {
  obtenerToken(): string | null;
  obtenerPermisos(): readonly string[];
  obtenerEmpresa(): Promise<{ ruc: string; token: string } | null>;
  navegar(micro: string, ruta: string): void;
  cerrarSesion(): void;
  actualizarNombreUsuario(nombre: unknown): void;
  recargarEmpresas(ruc: unknown): void;
  actualizarApariencia(): void;
}
