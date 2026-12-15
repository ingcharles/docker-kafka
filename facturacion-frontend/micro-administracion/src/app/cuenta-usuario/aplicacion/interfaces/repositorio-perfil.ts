import type { CambioContrasena } from '../../dominio/cuenta/interfaces/cambio-contrasena';
import type { Perfil } from '../../dominio/cuenta/interfaces/perfil';
import type { PerfilEditable } from '../../dominio/cuenta/interfaces/perfil-editable';

export interface RepositorioPerfil {
  obtener(): Promise<Perfil>;
  actualizar(datos: PerfilEditable): Promise<void>;
  cambiarContrasena(datos: CambioContrasena): Promise<void>;
}
