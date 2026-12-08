import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, recorrerPaginas, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogosSri } from '../../aplicacion/puertos';
import type { TipoTarifa } from '../../dominio/calculo/calculo';
import type { OpcionCatalogo } from '../../dominio/emitido/emitido';
import type { TarifaImpuesto } from '../../dominio/tarifa/tarifa';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const CATALOGO_TARIFAS = 'tarifa_impuesto';
const CATALOGO_FORMAS_PAGO = 'forma_pago';
const CATALOGO_TIPOS_IDENTIFICACION = 'tipo_identificacion';

/** Filas tal como las devuelve la API: columnas con el nombre de la tabla; los decimales llegan como texto. */
interface FilaTarifa {
  readonly impuesto_codigo: string;
  readonly codigo_porcentaje: string;
  readonly descripcion: string;
  readonly tarifa: string | number;
  readonly tipo_tarifa: TipoTarifa;
}

interface FilaCodigo {
  readonly codigo: string;
  readonly descripcion: string;
}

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
    }));
  }

  async listarFormasPago(): Promise<readonly OpcionCatalogo[]> {
    return this.listarCodigos(CATALOGO_FORMAS_PAGO);
  }

  async listarTiposIdentificacion(): Promise<readonly OpcionCatalogo[]> {
    return this.listarCodigos(CATALOGO_TIPOS_IDENTIFICACION);
  }

  private async listarCodigos(catalogo: string): Promise<readonly OpcionCatalogo[]> {
    const filas = await this.listarVigentes<FilaCodigo>(catalogo);
    return filas.map((fila) => ({ codigo: fila.codigo, descripcion: fila.descripcion }));
  }

  private async listarVigentes<T>(catalogo: string): Promise<T[]> {
    const { apiUrl } = await obtenerConfiguracion();
    const ruta = `${apiUrl}/catalogos/${catalogo}`;
    return recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<T>>(ruta, { params: Object.fromEntries(armarParametros(consulta, { vigentes: true })) })),
    );
  }
}
