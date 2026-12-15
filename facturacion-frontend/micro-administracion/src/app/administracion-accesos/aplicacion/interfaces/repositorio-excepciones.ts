import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { EfectoPermiso } from '../../dominio/accesos/tipos/efecto-permiso';
import type { Excepcion } from '../../dominio/accesos/interfaces/excepcion';

export interface RepositorioExcepciones {
  listar(ruc: string, usuarioId: string, consulta: ConsultaPagina): Promise<Pagina<Excepcion>>;
  guardar(ruc: string, usuarioId: string, permiso: string, efecto: EfectoPermiso): Promise<void>;
  quitar(ruc: string, usuarioId: string, permiso: string): Promise<void>;
}
