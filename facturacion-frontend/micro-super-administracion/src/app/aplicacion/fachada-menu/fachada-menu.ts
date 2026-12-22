import { Injectable, inject, signal } from '@angular/core';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import type { DatosModulo } from '../../dominio/plataforma/interfaces/datos-modulo';
import type { DatosOpcion } from '../../dominio/plataforma/interfaces/datos-opcion';
import type { FiltroModulos } from '../../dominio/plataforma/interfaces/filtro-modulos';
import type { FiltroOpciones } from '../../dominio/plataforma/interfaces/filtro-opciones';
import type { ModuloMenu } from '../../dominio/plataforma/interfaces/modulo-menu';
import type { OpcionMenu } from '../../dominio/plataforma/interfaces/opcion-menu';
import { validarModulo, validarOpcion } from '../../dominio/formularios/formularios';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { REPOSITORIO_MENU } from '../puertos';

const ORDEN_MODULOS = 'orden,asc';
const ORDEN_OPCIONES = 'orden,asc';

export const AVISO_MODULO_CREADO = 'Módulo creado, con sus permisos de acceso, lectura y escritura.';
export const AVISO_MODULO_CAMBIADO = 'Módulo actualizado.';
export const AVISO_MODULO_BORRADO = 'Módulo borrado.';
export const AVISO_OPCION_CREADA = 'Opción agregada al menú.';
export const AVISO_OPCION_CAMBIADA = 'Opción actualizada.';
export const AVISO_OPCION_BORRADA = 'Opción quitada del menú.';

// Caso de uso "menú de la plataforma": módulos, el árbol de carpetas y pantallas del menú y los iconos que muestra el shell.
// Cualquiera con acceso lo consulta; crear, cambiar o borrar lo permite la API solo a un super administrador.
@Injectable()
export class FachadaMenu extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_MENU);

  readonly moduloElegido = signal<ModuloMenu | null>(null);

  readonly modulos = new FachadaListadoPaginado<ModuloMenu, FiltroModulos>(
    (consulta, filtros) => this.repositorio.listarModulos(consulta, filtros),
    {},
    { orden: ORDEN_MODULOS },
  );

  readonly opciones = new FachadaListadoPaginado<OpcionMenu, FiltroOpciones>(
    (consulta, filtros) => this.repositorio.listarOpciones(consulta, filtros),
    {},
    { orden: ORDEN_OPCIONES },
  );

  /** Deja en la lista de opciones solo las del módulo elegido. */
  async elegirModulo(modulo: ModuloMenu): Promise<void> {
    this.limpiarMensajes();
    this.moduloElegido.set(modulo);
    await this.opciones.aplicarFiltros({ modulo: modulo.codigo });
  }

  async cerrarModulo(): Promise<void> {
    this.moduloElegido.set(null);
    await this.opciones.aplicarFiltros({});
  }

  async crearModulo(datos: DatosModulo): Promise<boolean> {
    const errores = validarModulo(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_MODULO_CREADO, async () => {
      await this.repositorio.crearModulo(datos);
      await this.modulos.cargar(0);
    });
  }

  async cambiarModulo(codigo: string, datos: Omit<DatosModulo, 'codigo'>): Promise<boolean> {
    const errores = validarModulo({ codigo, ...datos }, true);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_MODULO_CAMBIADO, async () => {
      await this.repositorio.actualizarModulo(codigo, datos);
      await this.modulos.cargar(this.modulos.pagina()?.page);
    });
  }

  borrarModulo(modulo: ModuloMenu): Promise<boolean> {
    return this.ejecutar(AVISO_MODULO_BORRADO, async () => {
      await this.repositorio.eliminarModulo(modulo.codigo);
      if (this.moduloElegido()?.codigo === modulo.codigo) {
        await this.cerrarModulo();
      }
      await this.modulos.cargar(0);
    });
  }

  crearOpcion(datos: DatosOpcion): Promise<boolean> {
    return this.cambiarOpciones(AVISO_OPCION_CREADA, validarOpcion(datos), () => this.repositorio.crearOpcion(datos));
  }

  cambiarOpcion(codigo: string, datos: Omit<DatosOpcion, 'codigo'>): Promise<boolean> {
    return this.cambiarOpciones(AVISO_OPCION_CAMBIADA, validarOpcion({ codigo, ...datos }, true), () => this.repositorio.actualizarOpcion(codigo, datos));
  }

  borrarOpcion(opcion: OpcionMenu): Promise<boolean> {
    return this.cambiarOpciones(AVISO_OPCION_BORRADA, [], () => this.repositorio.eliminarOpcion(opcion.codigo));
  }

  /** Aplica un cambio al árbol y vuelve a leer las opciones y los totales de pantallas de los módulos. */
  private async cambiarOpciones(aviso: string, errores: string[], cambio: () => Promise<void>): Promise<boolean> {
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(aviso, async () => {
      await cambio();
      await this.opciones.cargar(this.opciones.pagina()?.page);
      await this.modulos.cargar(this.modulos.pagina()?.page);
    });
  }
}
