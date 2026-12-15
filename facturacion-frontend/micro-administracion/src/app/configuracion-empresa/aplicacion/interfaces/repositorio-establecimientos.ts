import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { DatosEstablecimiento } from '../../dominio/establecimiento/interfaces/datos-establecimiento';
import type { DatosPuntoEmision } from '../../dominio/establecimiento/interfaces/datos-punto-emision';
import type { Establecimiento } from '../../dominio/establecimiento/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/establecimiento/interfaces/punto-emision';

export interface RepositorioEstablecimientos {
  listar(empresaId: string, consulta: ConsultaPagina): Promise<Pagina<Establecimiento>>;
  crear(empresaId: string, datos: DatosEstablecimiento): Promise<void>;
  actualizar(empresaId: string, id: string, datos: Omit<DatosEstablecimiento, 'codigo'>): Promise<void>;
  listarPuntos(empresaId: string, establecimientoId: string, consulta: ConsultaPagina): Promise<Pagina<PuntoEmision>>;
  crearPunto(empresaId: string, establecimientoId: string, datos: DatosPuntoEmision): Promise<void>;
  actualizarPunto(empresaId: string, establecimientoId: string, id: string, datos: Omit<DatosPuntoEmision, 'codigo'>): Promise<void>;
}
