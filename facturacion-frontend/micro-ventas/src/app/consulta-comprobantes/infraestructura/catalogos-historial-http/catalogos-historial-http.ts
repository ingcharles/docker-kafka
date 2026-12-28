import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo, type FilaCatalogo, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogosHistorial } from '../../aplicacion/interfaces/catalogos-historial';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const CATALOGO_PASOS = 'paso_saga';
const CATALOGO_ESTADOS_PASO = 'estado_paso_saga';
const CATALOGO_ESTADOS_ENVIO = 'estado_envio_sri';
const CATALOGO_ESTADOS_CORREO = 'estado_correo';
const COLUMNA_VALOR = 'codigo';
const COLUMNA_TEXTO = 'descripcion';

// Adaptador HTTP de los catálogos del historial (comprobantes-service): solo los activos, de 200 en 200.
@Injectable()
export class CatalogosHistorialHttp implements CatalogosHistorial {
  private readonly http = inject(HttpClient);

  listarPasos(): Promise<readonly ElementoCatalogo[]> {
    return this.listar(CATALOGO_PASOS);
  }

  listarEstadosPaso(): Promise<readonly ElementoCatalogo[]> {
    return this.listar(CATALOGO_ESTADOS_PASO);
  }

  listarEstadosEnvio(): Promise<readonly ElementoCatalogo[]> {
    return this.listar(CATALOGO_ESTADOS_ENVIO);
  }

  listarEstadosCorreo(): Promise<readonly ElementoCatalogo[]> {
    return this.listar(CATALOGO_ESTADOS_CORREO);
  }

  private async listar(catalogo: string): Promise<readonly ElementoCatalogo[]> {
    const { apiUrl } = await obtenerConfiguracion();
    const filas = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<FilaCatalogo>>(`${apiUrl}/catalogos/${catalogo}`, { params: Object.fromEntries(armarParametros(consulta, { activo: true })) })),
    );
    return convertirAElementosCatalogo(filas, COLUMNA_VALOR, COLUMNA_TEXTO);
  }
}
