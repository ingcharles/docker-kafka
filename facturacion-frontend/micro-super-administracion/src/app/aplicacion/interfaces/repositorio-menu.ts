import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { DatosModulo } from '../../dominio/plataforma/interfaces/datos-modulo';
import type { DatosOpcion } from '../../dominio/plataforma/interfaces/datos-opcion';
import type { FiltroModulos } from '../../dominio/plataforma/interfaces/filtro-modulos';
import type { FiltroOpciones } from '../../dominio/plataforma/interfaces/filtro-opciones';
import type { ModuloMenu } from '../../dominio/plataforma/interfaces/modulo-menu';
import type { OpcionMenu } from '../../dominio/plataforma/interfaces/opcion-menu';

/** Módulos y árbol del menú (carpetas y pantallas, con icono). Cambiarlos lo permite la API solo a un super administrador. */
export interface RepositorioMenu {
  listarModulos(consulta: ConsultaPagina, filtros: FiltroModulos): Promise<Pagina<ModuloMenu>>;
  crearModulo(datos: DatosModulo): Promise<void>;
  actualizarModulo(codigo: string, datos: Omit<DatosModulo, 'codigo'>): Promise<void>;
  eliminarModulo(codigo: string): Promise<void>;
  listarOpciones(consulta: ConsultaPagina, filtros: FiltroOpciones): Promise<Pagina<OpcionMenu>>;
  crearOpcion(datos: DatosOpcion): Promise<void>;
  actualizarOpcion(codigo: string, datos: Omit<DatosOpcion, 'codigo'>): Promise<void>;
  eliminarOpcion(codigo: string): Promise<void>;
}
