// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// filtran y cortan por página como lo hace el servidor.
import type { ConsultaPagina, ElementoCatalogo, Pagina } from '@facturacion-frontend/comun';
import type { Bodega } from '../dominio/bodega/interfaces/bodega';
import type { DatosBodega } from '../dominio/bodega/interfaces/datos-bodega';
import type { ExistenciaBodega } from '../dominio/bodega/interfaces/existencia-bodega';
import type { FiltrosBodegas } from '../dominio/bodega/interfaces/filtros-bodegas';
import type { Categoria } from '../dominio/categoria/interfaces/categoria';
import type { DatosCategoria } from '../dominio/categoria/interfaces/datos-categoria';
import type { FiltrosCategorias } from '../dominio/categoria/interfaces/filtros-categorias';
import type { CambiosItem } from '../dominio/item/interfaces/cambios-item';
import type { DatosItem } from '../dominio/item/interfaces/datos-item';
import type { FiltrosItems } from '../dominio/item/interfaces/filtros-items';
import type { Item } from '../dominio/item/interfaces/item';
import type { DatosAjuste } from '../dominio/kardex/interfaces/datos-ajuste';
import type { DatosTraspaso } from '../dominio/kardex/interfaces/datos-traspaso';
import type { DatosEntrada } from '../dominio/kardex/interfaces/datos-entrada';
import type { FiltrosKardex } from '../dominio/kardex/interfaces/filtros-kardex';
import type { MovimientoKardex } from '../dominio/kardex/interfaces/movimiento-kardex';
import type { TarifaImpuesto } from '../dominio/tarifa/interfaces/tarifa-impuesto';
import type { CatalogoTarifas } from './interfaces/catalogo-tarifas';
import type { CatalogoUnidadesMedida } from './interfaces/catalogo-unidades-medida';
import type { CatalogoTiposItem } from './interfaces/catalogo-tipos-item';
import type { CatalogoTiposMovimiento } from './interfaces/catalogo-tipos-movimiento';
import type { EmpresaActiva } from './interfaces/empresa-activa';
import type { EscrituraBodegas } from './interfaces/escritura-bodegas';
import type { EscrituraCategorias } from './interfaces/escritura-categorias';
import type { EscrituraItems } from './interfaces/escritura-items';
import type { EscrituraKardex } from './interfaces/escritura-kardex';
import type { LecturaBodegas } from './interfaces/lectura-bodegas';
import type { LecturaCategorias } from './interfaces/lectura-categorias';
import type { LecturaItems } from './interfaces/lectura-items';
import type { LecturaKardex } from './interfaces/lectura-kardex';
import type { Shell } from './interfaces/shell';

function cortar<T>(todas: readonly T[], consulta: ConsultaPagina): Pagina<T> {
  const inicio = consulta.page * consulta.limit;
  return {
    items: todas.slice(inicio, inicio + consulta.limit),
    page: consulta.page,
    limit: consulta.limit,
    total: todas.length,
    totalPages: Math.ceil(todas.length / consulta.limit),
  };
}

const FECHA = '2026-12-08T10:00:00Z';

export function crearItem(id: string, cambios: Partial<Item> = {}): Item {
  return {
    id, ruc: '1722039953001', tipo: 'PRODUCTO', categoriaId: null, codigoPrincipal: `C-${id}`, codigoAuxiliar: null,
    descripcion: `Ítem ${id}`, precioUnitario: 10, unidadMedida: null, cantidadDisponible: 5, cantidadReservada: 0, stockMinimo: 0,
    activo: true, codigoPorcentajeIva: '4', codigoIce: null, codigoIrbpnr: null, ...cambios,
  };
}

export class ItemsEnMemoria implements LecturaItems, EscrituraItems {
  readonly creados: { ruc: string; datos: DatosItem }[] = [];
  readonly cambios: { id: string; cambios: CambiosItem }[] = [];
  ultimosFiltros: FiltrosItems = {};
  constructor(private items: Item[] = []) {}

  async listar(consulta: ConsultaPagina, filtros: FiltrosItems): Promise<Pagina<Item>> {
    this.ultimosFiltros = filtros;
    const filtrados = this.items.filter(
      (item) => (!filtros.tipo || item.tipo === filtros.tipo) && (filtros.activo === undefined || item.activo === filtros.activo),
    );
    return cortar(filtrados, consulta);
  }

  async crear(ruc: string, datos: DatosItem): Promise<void> {
    this.creados.push({ ruc, datos });
    this.items = [...this.items, crearItem(`n${this.items.length + 1}`, { descripcion: datos.descripcion, tipo: datos.tipo })];
  }

  async actualizar(id: string, cambios: CambiosItem): Promise<void> {
    this.cambios.push({ id, cambios });
    this.items = this.items.map((item) => (item.id === id ? { ...item, descripcion: cambios.descripcion, activo: cambios.activo } : item));
  }
}

export class CatalogoUnidadesMedidaEnMemoria implements CatalogoUnidadesMedida {
  constructor(private readonly unidades: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.unidades;
  }
}

export class CatalogoTiposItemEnMemoria implements CatalogoTiposItem {
  constructor(private readonly tipos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.tipos;
  }
}

export class CatalogoTiposMovimientoEnMemoria implements CatalogoTiposMovimiento {
  constructor(private readonly tipos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.tipos;
  }
}

export class CategoriasEnMemoria implements LecturaCategorias, EscrituraCategorias {
  readonly creadas: DatosCategoria[] = [];
  constructor(private categorias: Categoria[] = []) {}

  async listar(consulta: ConsultaPagina, filtros: FiltrosCategorias): Promise<Pagina<Categoria>> {
    return cortar(this.categorias.filter((c) => filtros.activa === undefined || c.activa === filtros.activa), consulta);
  }

  async crear(datos: DatosCategoria): Promise<void> {
    this.creadas.push(datos);
    this.categorias = [...this.categorias, { id: `cat-${this.categorias.length + 1}`, ...datos, categoriaPadreId: datos.categoriaPadreId || null, descripcion: datos.descripcion || null, creadoEn: FECHA }];
  }

  async actualizar(id: string, datos: DatosCategoria): Promise<void> {
    this.categorias = this.categorias.map((c) => (c.id === id ? { ...c, ...datos, categoriaPadreId: datos.categoriaPadreId || null } : c));
  }
}

export function crearBodega(id: string, cambios: Partial<Bodega> = {}): Bodega {
  return {
    id, ruc: '1722039953001', codigo: id, nombre: `Bodega ${id}`, direccion: null, esPrincipal: false, activa: true, creadoEn: FECHA,
    actualizadoEn: FECHA, ...cambios,
  };
}

export class BodegasEnMemoria implements LecturaBodegas, EscrituraBodegas {
  readonly creadas: DatosBodega[] = [];
  ultimosFiltros: FiltrosBodegas = {};
  constructor(
    private bodegas: Bodega[] = [],
    private readonly existencias: Record<string, ExistenciaBodega[]> = {},
  ) {}

  async listar(consulta: ConsultaPagina, filtros: FiltrosBodegas): Promise<Pagina<Bodega>> {
    this.ultimosFiltros = filtros;
    return cortar(this.bodegas.filter((b) => filtros.activa === undefined || b.activa === filtros.activa), consulta);
  }

  async listarExistencias(itemId: string): Promise<readonly ExistenciaBodega[]> {
    return this.existencias[itemId] ?? [];
  }

  async crear(datos: DatosBodega): Promise<void> {
    this.creadas.push(datos);
    this.bodegas = [
      ...this.bodegas,
      crearBodega(`b-${this.bodegas.length + 1}`, { codigo: datos.codigo, nombre: datos.nombre, esPrincipal: this.bodegas.length === 0 }),
    ];
  }

  async actualizar(id: string, datos: DatosBodega): Promise<void> {
    this.bodegas = this.bodegas.map((b) => {
      if (b.id === id) {
        return { ...b, nombre: datos.nombre, activa: datos.activa, esPrincipal: b.esPrincipal || datos.esPrincipal };
      }
      return datos.esPrincipal ? { ...b, esPrincipal: false } : b;
    });
  }
}

export class KardexEnMemoria implements LecturaKardex, EscrituraKardex {
  readonly entradas: { itemId: string; datos: DatosEntrada }[] = [];
  readonly ajustes: { itemId: string; datos: DatosAjuste }[] = [];
  readonly traspasos: { itemId: string; datos: DatosTraspaso }[] = [];
  constructor(private readonly movimientos: Record<string, MovimientoKardex[]> = {}) {}

  async listar(itemId: string, consulta: ConsultaPagina, filtros: FiltrosKardex): Promise<Pagina<MovimientoKardex>> {
    const todos = (this.movimientos[itemId] ?? []).filter(
      (m) => (!filtros.tipoMovimiento || m.tipoMovimiento === filtros.tipoMovimiento) && (!filtros.bodegaId || m.bodegaId === filtros.bodegaId),
    );
    return cortar(todos, consulta);
  }

  async registrarEntrada(itemId: string, datos: DatosEntrada): Promise<void> {
    this.entradas.push({ itemId, datos });
    this.agregar(itemId, 'ENTRADA', datos.cantidad ?? 0, datos.bodegaId);
  }

  async registrarAjuste(itemId: string, datos: DatosAjuste): Promise<void> {
    this.ajustes.push({ itemId, datos });
    this.agregar(itemId, datos.positivo ? 'AJUSTE_POSITIVO' : 'AJUSTE_NEGATIVO', datos.cantidad ?? 0, datos.bodegaId);
  }

  async registrarTraspaso(itemId: string, datos: DatosTraspaso): Promise<void> {
    this.traspasos.push({ itemId, datos });
    this.agregar(itemId, 'TRASPASO_SALIDA', datos.cantidad ?? 0, datos.bodegaOrigenId);
    this.agregar(itemId, 'TRASPASO_ENTRADA', datos.cantidad ?? 0, datos.bodegaDestinoId);
  }

  private agregar(itemId: string, tipo: MovimientoKardex['tipoMovimiento'], cantidad: number, bodegaId: string): void {
    const actuales = this.movimientos[itemId] ?? [];
    this.movimientos[itemId] = [
      ...actuales,
      {
        id: `m-${actuales.length + 1}`, bodegaId, tipoMovimiento: tipo, cantidad, costoUnitario: null, cantidadSaldo: cantidad, costoPromedioSaldo: 1,
        valorSaldo: cantidad, referenciaDocumento: null, motivo: null, creadoEn: FECHA,
      },
    ];
  }
}

export class TarifasEnMemoria implements CatalogoTarifas {
  constructor(private readonly tarifas: readonly TarifaImpuesto[] = []) {}
  async listarVigentes(): Promise<readonly TarifaImpuesto[]> {
    return this.tarifas;
  }
}

export class EmpresaActivaEnMemoria implements EmpresaActiva {
  constructor(private readonly ruc: string | null = '1722039953001') {}
  async obtenerRuc(): Promise<string | null> {
    return this.ruc;
  }
}

export class ShellEnMemoria implements Shell {
  readonly navegaciones: string[] = [];
  readonly migas: (readonly { label: string }[])[] = [];
  constructor(private readonly permisos: readonly string[] | null = null) {}
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return this.permisos;
  }
  navegar(ruta: string): void {
    this.navegaciones.push(ruta);
  }
  ponerMigas(migas: readonly { label: string }[]): void {
    this.migas.push(migas);
  }
}
