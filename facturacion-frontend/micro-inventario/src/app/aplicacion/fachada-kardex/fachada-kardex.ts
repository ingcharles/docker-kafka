import { Injectable, inject, signal } from '@angular/core';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import { esProducto } from '../../dominio/item/item';
import type { Item } from '../../dominio/item/interfaces/item';
import { validarAjuste, validarEntrada } from '../../dominio/kardex/kardex';
import type { DatosAjuste } from '../../dominio/kardex/interfaces/datos-ajuste';
import type { DatosEntrada } from '../../dominio/kardex/interfaces/datos-entrada';
import type { FiltrosKardex } from '../../dominio/kardex/interfaces/filtros-kardex';
import type { MovimientoKardex } from '../../dominio/kardex/interfaces/movimiento-kardex';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { ESCRITURA_KARDEX, LECTURA_KARDEX } from '../puertos';

const ORDEN = 'creadoEn,desc';

export const AVISO_ENTRADA = 'Entrada registrada.';
export const AVISO_AJUSTE = 'Ajuste registrado.';
export const ERROR_SIN_KARDEX = 'Solo los productos llevan kárdex; un servicio no tiene existencias.';

// Caso de uso "kárdex": los movimientos de un producto, y registrar entradas y ajustes (las salidas las hace la venta).
@Injectable()
export class FachadaKardex extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_KARDEX);
  private readonly escritura = inject(ESCRITURA_KARDEX);

  readonly itemElegido = signal<Item | null>(null);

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
    await this.movimientos.aplicarFiltros({});
    return true;
  }

  cerrar(): void {
    this.itemElegido.set(null);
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

  private async registrar(errores: string[], aviso: string, accion: (itemId: string) => Promise<void>): Promise<boolean> {
    const item = this.itemElegido();
    if (!item || errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(aviso, async () => {
      await accion(item.id);
      await this.movimientos.cargar(0);
    });
  }
}
