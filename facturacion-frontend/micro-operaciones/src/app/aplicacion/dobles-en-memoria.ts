// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// cortan por página y límite como lo hace el servidor.
import { armarPaginaEnMemoria, type ConsultaPagina, type ElementoCatalogo, type Pagina } from '@facturacion-frontend/comun';
import type { FiltroSagas } from '../dominio/saga/interfaces/filtro-sagas';
import type { Saga } from '../dominio/saga/interfaces/saga';
import type { AccionesSagas } from './interfaces/acciones-sagas';
import type { CatalogosPasosSaga } from './interfaces/catalogos-pasos-saga';
import type { CatalogoEstadosSaga } from './interfaces/catalogo-estados-saga';
import type { LecturaSagas } from './interfaces/lectura-sagas';
import type { Shell } from './interfaces/shell';

export class LecturaSagasEnMemoria implements LecturaSagas {
  consultas: FiltroSagas[] = [];
  constructor(private readonly sagas: readonly Saga[] = []) {}
  async listar(consulta: ConsultaPagina, filtros: FiltroSagas): Promise<Pagina<Saga>> {
    this.consultas.push(filtros);
    const filtradas = this.sagas.filter((saga) => !filtros.state || saga.state === filtros.state);
    return armarPaginaEnMemoria(filtradas, consulta);
  }
  async obtener(comprobanteId: string): Promise<Saga> {
    const saga = this.sagas.find((candidata) => candidata.comprobanteId === comprobanteId);
    if (!saga) {
      throw new Error('No hay saga para ese comprobante.');
    }
    return saga;
  }
}

export class AccionesSagasEnMemoria implements AccionesSagas {
  readonly reintentadas: string[] = [];
  readonly limites: number[] = [];
  constructor(private readonly solicitados = 0) {}
  async reintentar(comprobanteId: string): Promise<void> {
    this.reintentadas.push(comprobanteId);
  }
  async reenviarCorreosFallidos(limite: number): Promise<number> {
    this.limites.push(limite);
    return this.solicitados;
  }
}

export class CatalogoEstadosSagaEnMemoria implements CatalogoEstadosSaga {
  constructor(private readonly estados: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.estados;
  }
}

export class ShellEnMemoria implements Shell {
  readonly rutas: string[] = [];
  readonly migas: (readonly { label: string; href?: string }[])[] = [];
  constructor(private readonly permisos: readonly string[] | null = null) {}
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return this.permisos;
  }
  navegar(ruta: string): void {
    this.rutas.push(ruta);
  }
  ponerMigas(migas: readonly { label: string; href?: string }[]): void {
    this.migas.push(migas);
  }
}

export class CatalogosPasosSagaEnMemoria implements CatalogosPasosSaga {
  constructor(private readonly pasos: readonly ElementoCatalogo[] = [], private readonly estados: readonly ElementoCatalogo[] = []) {}

  async listarPasos(): Promise<readonly ElementoCatalogo[]> {
    return this.pasos;
  }

  async listarEstadosPaso(): Promise<readonly ElementoCatalogo[]> {
    return this.estados;
  }
}
