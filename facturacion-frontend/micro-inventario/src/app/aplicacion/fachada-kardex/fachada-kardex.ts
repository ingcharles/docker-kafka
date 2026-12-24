import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError, recorrerPaginas } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import type { Bodega } from '../../dominio/bodega/interfaces/bodega';
import type { ExistenciaBodega } from '../../dominio/bodega/interfaces/existencia-bodega';
import { esProducto } from '../../dominio/item/item';
import type { Item } from '../../dominio/item/interfaces/item';
import { validarAjuste, validarEntrada, validarTraspaso } from '../../dominio/kardex/kardex';
import type { DatosAjuste } from '../../dominio/kardex/interfaces/datos-ajuste';
import type { DatosTraspaso } from '../../dominio/kardex/interfaces/datos-traspaso';
import type { DatosEntrada } from '../../dominio/kardex/interfaces/datos-entrada';
import type { FiltrosKardex } from '../../dominio/kardex/interfaces/filtros-kardex';
import type { MovimientoKardex } from '../../dominio/kardex/interfaces/movimiento-kardex';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { CATALOGO_TIPOS_MOVIMIENTO, ESCRITURA_KARDEX, LECTURA_BODEGAS, LECTURA_KARDEX } from '../puertos';

const ORDEN = 'creadoEn,desc';

export const AVISO_ENTRADA = 'Entrada registrada.';
export const AVISO_AJUSTE = 'Ajuste registrado.';
export const AVISO_TRASPASO = 'Traspaso registrado.';
export const ERROR_SIN_KARDEX = 'Solo los productos llevan kárdex; un servicio no tiene existencias.';

// Caso de uso "kárdex": los movimientos de un producto (de todas sus bodegas o de una), lo que tiene en cada bodega, y
// registrar entradas, ajustes y traspasos entre bodegas (las salidas las hace la venta).
@Injectable()
export class FachadaKardex extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_KARDEX);
  private readonly escritura = inject(ESCRITURA_KARDEX);
  private readonly bodegasLectura = inject(LECTURA_BODEGAS);

  private readonly catalogoTipos = inject(CATALOGO_TIPOS_MOVIMIENTO);

  readonly tiposMovimiento = new ListaCatalogo(() => this.catalogoTipos.listar());
  readonly itemElegido = signal<Item | null>(null);
  /** Todas las bodegas de la empresa (también las inactivas: sus movimientos siguen en el kárdex). */
  readonly bodegas = signal<readonly Bodega[]>([]);
  readonly existencias = signal<readonly ExistenciaBodega[]>([]);
  readonly errorExistencias = signal<string | undefined>(undefined);

  readonly movimientos = new FachadaListadoPaginado<MovimientoKardex, FiltrosKardex>(
    (consulta, filtros) => this.lectura.listar(this.itemElegido()?.id ?? '', consulta, filtros),
    {},
    { orden: ORDEN },
  );

  async elegir(item: Item): Promise<boolean> {
    this.limpiarMensajes();
    if (!esProducto(item)) {
      this.itemElegido.set(null);
      return this.fallar([ERROR_SIN_KARDEX]);
    }
    this.itemElegido.set(item);
    await Promise.all([this.movimientos.aplicarFiltros({}), this.cargarBodegasYExistencias(item.id), this.tiposMovimiento.cargar()]);
    return true;
  }

  cerrar(): void {
    this.itemElegido.set(null);
    this.existencias.set([]);
  }

  filtrar(filtros: FiltrosKardex): Promise<void> {
    return this.movimientos.aplicarFiltros(filtros);
  }

  async registrarEntrada(datos: DatosEntrada): Promise<boolean> {
    return this.registrar(validarEntrada(datos), AVISO_ENTRADA, (itemId) => this.escritura.registrarEntrada(itemId, datos));
  }

  async registrarAjuste(datos: DatosAjuste): Promise<boolean> {
    return this.registrar(validarAjuste(datos), AVISO_AJUSTE, (itemId) => this.escritura.registrarAjuste(itemId, datos));
  }

  async registrarTraspaso(datos: DatosTraspaso): Promise<boolean> {
    return this.registrar(validarTraspaso(datos), AVISO_TRASPASO, (itemId) => this.escritura.registrarTraspaso(itemId, datos));
  }

  private async registrar(errores: string[], aviso: string, accion: (itemId: string) => Promise<void>): Promise<boolean> {
    const item = this.itemElegido();
    if (!item || errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(aviso, async () => {
      await accion(item.id);
      await Promise.all([this.movimientos.cargar(0), this.cargarExistencias(item.id)]);
    });
  }

  /** Las bodegas se piden una vez por ítem elegido; sirven de opciones y para poner nombre a cada movimiento. */
  private async cargarBodegasYExistencias(itemId: string): Promise<void> {
    try {
      this.bodegas.set(await recorrerPaginas((consulta) => this.bodegasLectura.listar(consulta, {})));
    } catch (error) {
      this.errorExistencias.set(obtenerMensajeDeError(error));
      return;
    }
    await this.cargarExistencias(itemId);
  }

  private async cargarExistencias(itemId: string): Promise<void> {
    this.errorExistencias.set(undefined);
    try {
      this.existencias.set(await this.bodegasLectura.listarExistencias(itemId));
    } catch (error) {
      this.errorExistencias.set(obtenerMensajeDeError(error));
    }
  }
}
