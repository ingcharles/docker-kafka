import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError, recorrerPaginas } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import type { Bodega } from '../../dominio/bodega/interfaces/bodega';
import type { Categoria } from '../../dominio/categoria/interfaces/categoria';
import { validarCambiosItem, validarItem } from '../../dominio/item/item';
import type { CambiosItem } from '../../dominio/item/interfaces/cambios-item';
import type { DatosItem } from '../../dominio/item/interfaces/datos-item';
import type { FiltrosItems } from '../../dominio/item/interfaces/filtros-items';
import type { Item } from '../../dominio/item/interfaces/item';
import type { TarifaImpuesto } from '../../dominio/tarifa/interfaces/tarifa-impuesto';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { CATALOGO_TARIFAS, CATALOGO_TIPOS_ITEM, CATALOGO_UNIDADES_MEDIDA, EMPRESA_ACTIVA, ESCRITURA_ITEMS, LECTURA_BODEGAS, LECTURA_CATEGORIAS, LECTURA_ITEMS } from '../puertos';

const ORDEN = 'descripcion,asc';

export const AVISO_ITEM_CREADO = 'Ítem creado.';
export const AVISO_ITEM_CAMBIADO = 'Ítem actualizado.';
export const ERROR_SIN_EMPRESA = 'No hay una empresa activa. Elige una en la barra superior.';

// Caso de uso "ítems": listado con filtros, alta y cambios. Las tarifas y categorías son las opciones del formulario.
@Injectable()
export class FachadaItems extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_ITEMS);
  private readonly escritura = inject(ESCRITURA_ITEMS);
  private readonly categorias = inject(LECTURA_CATEGORIAS);
  private readonly bodegas = inject(LECTURA_BODEGAS);
  private readonly catalogo = inject(CATALOGO_TARIFAS);
  private readonly catalogoUnidades = inject(CATALOGO_UNIDADES_MEDIDA);
  private readonly catalogoTipos = inject(CATALOGO_TIPOS_ITEM);
  private readonly empresa = inject(EMPRESA_ACTIVA);

  readonly errorCarga = signal<string | undefined>(undefined);
  readonly tarifas = signal<readonly TarifaImpuesto[]>([]);
  /** Las unidades de medida salen del catálogo de la base de datos, no de una lista en el código. */
  readonly unidadesMedida = new ListaCatalogo(() => this.catalogoUnidades.listar());
  readonly tiposItem = new ListaCatalogo(() => this.catalogoTipos.listar());
  readonly categoriasActivas = signal<readonly Categoria[]>([]);
  /** Dónde puede entrar la existencia inicial de un producto nuevo. */
  readonly bodegasActivas = signal<readonly Bodega[]>([]);

  readonly items = new FachadaListadoPaginado<Item, FiltrosItems>(
    (consulta, filtros) => this.lectura.listar(consulta, filtros),
    {},
    { orden: ORDEN },
  );

  /** El listado guarda su propio error (lo muestra la tabla); errorCarga es el de las opciones del formulario. */
  async cargar(): Promise<void> {
    this.errorCarga.set(undefined);
    await Promise.all([this.items.cargar(0), this.cargarOpciones()]);
  }

  private async cargarOpciones(): Promise<void> {
    try {
      const [tarifas, categorias, bodegas] = await Promise.all([
        this.catalogo.listarVigentes(),
        recorrerPaginas((consulta) => this.categorias.listar(consulta, { activa: true })),
        recorrerPaginas((consulta) => this.bodegas.listar(consulta, { activa: true })),
      ]);
      this.tarifas.set(tarifas);
      this.categoriasActivas.set(categorias);
      this.bodegasActivas.set(bodegas);
      await Promise.all([this.unidadesMedida.cargar(), this.tiposItem.cargar()]);
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    }
  }

  filtrar(filtros: FiltrosItems): Promise<void> {
    return this.items.aplicarFiltros(filtros);
  }

  /** Vuelve a leer la página actual (por ejemplo, tras un movimiento de kárdex que cambia las existencias). */
  recargar(): Promise<void> {
    return this.items.cargar(this.items.pagina()?.page);
  }

  async crear(datos: DatosItem): Promise<boolean> {
    const errores = validarItem(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    const ruc = await this.empresa.obtenerRuc();
    if (!ruc) {
      return this.fallar([ERROR_SIN_EMPRESA]);
    }
    return this.ejecutar(AVISO_ITEM_CREADO, async () => {
      await this.escritura.crear(ruc, datos);
      await this.items.cargar(0);
    });
  }

  async actualizar(id: string, cambios: CambiosItem): Promise<boolean> {
    const errores = validarCambiosItem(cambios);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_ITEM_CAMBIADO, async () => {
      await this.escritura.actualizar(id, cambios);
      await this.recargar();
    });
  }
}
