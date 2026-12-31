import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, copiarPredeterminado, recorrerPaginas, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogosSri } from '../../aplicacion/interfaces/catalogos-sri';
import type { OpcionCatalogo } from '../../dominio/emitido/interfaces/opcion-catalogo';
import type { CodigoRetencion } from '../../dominio/retencion/interfaces/codigo-retencion';
import type { TarifaImpuesto } from '../../dominio/tarifa/interfaces/tarifa-impuesto';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { FilaTarifa } from './interfaces/fila-tarifa';
import type { FilaCodigo } from './interfaces/fila-codigo';
import type { FilaRegimenRimpe } from './interfaces/fila-regimen-rimpe';
import type { FilaRetencion } from './interfaces/fila-retencion';

const CATALOGO_TARIFAS = 'tarifa_impuesto';
const CATALOGO_FORMAS_PAGO = 'forma_pago';
const CATALOGO_TIPOS_IDENTIFICACION = 'tipo_identificacion';
const CATALOGO_IMPUESTOS_RETENCION = 'impuesto_retencion';
const CATALOGO_RETENCIONES = 'retencion';
const CATALOGO_SUSTENTOS = 'sustento_tributario';
const CATALOGO_TIPOS_COMPROBANTE = 'tipo_comprobante';
const CATALOGO_REGIMENES_RIMPE = 'regimen_rimpe';

// Adaptador HTTP de los catálogos del SRI (comprobantes-service): solo las filas activas y vigentes hoy.
@Injectable()
export class CatalogosSriHttp implements CatalogosSri {
  private readonly http = inject(HttpClient);

  async listarTarifas(): Promise<readonly TarifaImpuesto[]> {
    const filas = await this.listarVigentes<FilaTarifa>(CATALOGO_TARIFAS);
    return filas.map((fila) => ({
      impuestoCodigo: fila.impuesto_codigo,
      codigoPorcentaje: fila.codigo_porcentaje,
      descripcion: fila.descripcion,
      tarifa: Number(fila.tarifa),
      tipoTarifa: fila.tipo_tarifa,
      ...copiarPredeterminado(fila),
    }));
  }

  async listarFormasPago(): Promise<readonly OpcionCatalogo[]> {
    return this.listarCodigos(CATALOGO_FORMAS_PAGO);
  }

  async listarTiposIdentificacion(): Promise<readonly OpcionCatalogo[]> {
    return this.listarCodigos(CATALOGO_TIPOS_IDENTIFICACION);
  }

  async listarImpuestosRetencion(): Promise<readonly OpcionCatalogo[]> {
    return this.listarCodigos(CATALOGO_IMPUESTOS_RETENCION);
  }

  async listarCodigosRetencion(): Promise<readonly CodigoRetencion[]> {
    const filas = await this.listarVigentes<FilaRetencion>(CATALOGO_RETENCIONES);
    return filas.map((fila) => ({
      impuestoCodigo: fila.impuesto_codigo,
      codigo: fila.codigo,
      descripcion: fila.descripcion,
      porcentaje: Number(fila.porcentaje),
      porcentajeMaximo: fila.porcentaje_maximo === null ? null : Number(fila.porcentaje_maximo),
      ...copiarPredeterminado(fila),
    }));
  }

  async listarSustentos(): Promise<readonly OpcionCatalogo[]> {
    return this.listarCodigos(CATALOGO_SUSTENTOS);
  }

  async listarLeyendasRimpe(): Promise<readonly OpcionCatalogo[]> {
    const filas = await this.listarVigentes<FilaRegimenRimpe>(CATALOGO_REGIMENES_RIMPE);
    return filas.map((fila) => ({ codigo: fila.codigo, descripcion: fila.leyenda }));
  }

  async listarTiposComprobante(): Promise<readonly OpcionCatalogo[]> {
    return this.listarCodigos(CATALOGO_TIPOS_COMPROBANTE);
  }

  private async listarCodigos(catalogo: string): Promise<readonly OpcionCatalogo[]> {
    const filas = await this.listarVigentes<FilaCodigo>(catalogo);
    return filas.map((fila) => ({ codigo: fila.codigo, descripcion: fila.descripcion, ...copiarPredeterminado(fila) }));
  }

  private async listarVigentes<T>(catalogo: string): Promise<T[]> {
    const { apiUrl } = await obtenerConfiguracion();
    const ruta = `${apiUrl}/catalogos/${catalogo}`;
    return recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<T>>(ruta, { params: Object.fromEntries(armarParametros(consulta, { vigentes: true })) })),
    );
  }
}
