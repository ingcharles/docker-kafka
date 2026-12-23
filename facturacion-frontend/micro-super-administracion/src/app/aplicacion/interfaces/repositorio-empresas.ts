import type { NuevaEmpresa } from '../../dominio/empresas/interfaces/nueva-empresa';

/** Alta de empresas (firma-electronica-service). Solo responde con el token de super administrador de la plataforma. */
export interface RepositorioEmpresas {
  crear(datos: NuevaEmpresa): Promise<void>;
}
