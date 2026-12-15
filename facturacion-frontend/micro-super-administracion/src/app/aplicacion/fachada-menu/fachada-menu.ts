import { Injectable, inject, signal } from '@angular/core';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import type { DatosModulo } from '../../dominio/plataforma/interfaces/datos-modulo';
import type { DatosOpcion } from '../../dominio/plataforma/interfaces/datos-opcion';
import type { FiltroModulos } from '../../dominio/plataforma/interfaces/filtro-modulos';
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
export const AVISO_OPCION_CREADA = 'Pantalla agregada al módulo.';
export const AVISO_OPCION_CAMBIADA = 'Pantalla actualizada.';
export const AVISO_OPCION_BORRADA = 'Pantalla quitada del módulo.';

// Caso de uso "menú de la plataforma": módulos, sus pantallas y los iconos que muestra el shell. Cualquiera con acceso
// lo consulta; crear, cambiar o borrar lo permite la API solo a un super administrador.
@Injectable()
export class FachadaMenu extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_MENU);

  readonly moduloElegido = signal<ModuloMenu | null>(null);

  readonly modulos = new FachadaListadoPaginado<ModuloMenu, FiltroModulos>(
    (consulta, filtros) => this.repositorio.listarModulos(consulta, filtros),
    {},
    { orden: ORDEN_MODULOS },
  );

  readonly opciones = new FachadaListadoPaginado<OpcionMenu>(
    (consulta) => this.repositorio.listarOpciones(this.moduloElegido()?.codigo ?? '', consulta),
    undefined,
    { orden: ORDEN_OPCIONES },
  );

  async elegirModulo(modulo: ModuloMenu): Promise<void> {
    this.limpiarMensajes();
    this.moduloElegido.set(modulo);
    await this.opciones.cargar(0);
  }

  cerrarModulo(): void {
    this.moduloElegido.set(null);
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
        this.cerrarModulo();
      }
      await this.modulos.cargar(0);
    });
  }

  crearOpcion(datos: DatosOpcion): Promise<boolean> {
    return this.cambiarOpciones(datos, AVISO_OPCION_CREADA, (modulo) => validarOpcion(modulo, datos), (modulo) =>
      this.repositorio.crearOpcion(modulo, datos),
    );
  }

  cambiarOpcion(ruta: string, datos: Omit<DatosOpcion, 'ruta'>): Promise<boolean> {
    return this.cambiarOpciones({ ruta, ...datos }, AVISO_OPCION_CAMBIADA, (modulo) => validarOpcion(modulo, { ruta, ...datos }, true),
      (modulo) => this.repositorio.actualizarOpcion(modulo, ruta, datos),
    );
  }

  borrarOpcion(opcion: OpcionMenu): Promise<boolean> {
    return this.cambiarOpciones(opcion, AVISO_OPCION_BORRADA, () => [], (modulo) => this.repositorio.eliminarOpcion(modulo, opcion.ruta));
  }

  /** Aplica un cambio a las pantallas del módulo elegido y vuelve a leer sus pantallas y los totales de los módulos. */
  private async cambiarOpciones(
    _datos: unknown,
    aviso: string,
    validar: (modulo: string) => string[],
    cambio: (modulo: string) => Promise<void>,
  ): Promise<boolean> {
    const modulo = this.moduloElegido();
    if (modulo === null) {
      return false;
    }
    const errores = validar(modulo.codigo);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(aviso, async () => {
      await cambio(modulo.codigo);
      await this.opciones.cargar(this.opciones.pagina()?.page);
      await this.modulos.cargar(this.modulos.pagina()?.page);
      this.moduloElegido.set(this.modulos.items().find((otro) => otro.codigo === modulo.codigo) ?? modulo);
    });
  }
}
