import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { EmpresaRegistrada } from '../../dominio/empresas/interfaces/empresa-registrada';
import type { NuevaEmpresa } from '../../dominio/empresas/interfaces/nueva-empresa';

/** Alta de empresas (firma-electronica-service). Solo responde con el token de super administrador de la plataforma. */
export interface RepositorioEmpresas {
  crear(datos: NuevaEmpresa): Promise<void>;
  /** Todas las empresas registradas, por razón social. */
  listar(consulta: ConsultaPagina): Promise<Pagina<EmpresaRegistrada>>;
  actualizar(empresa: EmpresaRegistrada): Promise<void>;
}
