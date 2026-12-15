import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { DatosModulo } from '../../dominio/plataforma/interfaces/datos-modulo';
import type { DatosOpcion } from '../../dominio/plataforma/interfaces/datos-opcion';
import type { FiltroModulos } from '../../dominio/plataforma/interfaces/filtro-modulos';
import type { ModuloMenu } from '../../dominio/plataforma/interfaces/modulo-menu';
import type { OpcionMenu } from '../../dominio/plataforma/interfaces/opcion-menu';

/** Módulos del menú y sus pantallas (con icono). Cambiarlos lo permite la API solo a un super administrador. */
export interface RepositorioMenu {
  listarModulos(consulta: ConsultaPagina, filtros: FiltroModulos): Promise<Pagina<ModuloMenu>>;
  crearModulo(datos: DatosModulo): Promise<void>;
  actualizarModulo(codigo: string, datos: Omit<DatosModulo, 'codigo'>): Promise<void>;
  eliminarModulo(codigo: string): Promise<void>;
  listarOpciones(modulo: string, consulta: ConsultaPagina): Promise<Pagina<OpcionMenu>>;
  crearOpcion(modulo: string, datos: DatosOpcion): Promise<void>;
  actualizarOpcion(modulo: string, ruta: string, datos: Omit<DatosOpcion, 'ruta'>): Promise<void>;
  eliminarOpcion(modulo: string, ruta: string): Promise<void>;
}
