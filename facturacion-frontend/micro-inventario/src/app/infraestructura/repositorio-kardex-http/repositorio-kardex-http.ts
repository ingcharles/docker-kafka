import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { EscrituraKardex } from '../../aplicacion/interfaces/escritura-kardex';
import type { LecturaKardex } from '../../aplicacion/interfaces/lectura-kardex';
import type { DatosAjuste } from '../../dominio/kardex/interfaces/datos-ajuste';
import type { DatosTraspaso } from '../../dominio/kardex/interfaces/datos-traspaso';
import type { DatosEntrada } from '../../dominio/kardex/interfaces/datos-entrada';
import type { FiltrosKardex } from '../../dominio/kardex/interfaces/filtros-kardex';
import type { MovimientoKardex } from '../../dominio/kardex/interfaces/movimiento-kardex';
import { obtenerConfiguracion } from '../configuracion/configuracion';

function vacioANulo(texto: string): string | null {
  const limpio = texto.trim();
  return limpio === '' ? null : limpio;
}

// Adaptador HTTP del kárdex de un ítem (inventario-service).
@Injectable()
export class RepositorioKardexHttp implements LecturaKardex, EscrituraKardex {
  private readonly http = inject(HttpClient);

  async listar(itemId: string, consulta: ConsultaPagina, filtros: FiltrosKardex): Promise<Pagina<MovimientoKardex>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<MovimientoKardex>>(await this.ruta(itemId), { params }));
  }

  async registrarEntrada(itemId: string, datos: DatosEntrada): Promise<void> {
    const cuerpo = {
      bodegaId: vacioANulo(datos.bodegaId),
      cantidad: datos.cantidad,
      costoUnitario: datos.costoUnitario,
      referenciaDocumento: vacioANulo(datos.referenciaDocumento),
      motivo: vacioANulo(datos.motivo),
    };
    await firstValueFrom(this.http.post<unknown>(`${await this.ruta(itemId)}/entradas`, cuerpo));
  }

  async registrarAjuste(itemId: string, datos: DatosAjuste): Promise<void> {
    const cuerpo = { bodegaId: vacioANulo(datos.bodegaId), cantidad: datos.cantidad, positivo: datos.positivo, motivo: datos.motivo.trim() };
    await firstValueFrom(this.http.post<unknown>(`${await this.ruta(itemId)}/ajustes`, cuerpo));
  }

  async registrarTraspaso(itemId: string, datos: DatosTraspaso): Promise<void> {
    const cuerpo = {
      bodegaOrigenId: datos.bodegaOrigenId,
      bodegaDestinoId: datos.bodegaDestinoId,
      cantidad: datos.cantidad,
      motivo: vacioANulo(datos.motivo),
    };
    await firstValueFrom(this.http.post<unknown>(`${await this.ruta(itemId)}/traspasos`, cuerpo));
  }

  private async ruta(itemId: string): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/items/${encodeURIComponent(itemId)}/kardex`;
  }
}
