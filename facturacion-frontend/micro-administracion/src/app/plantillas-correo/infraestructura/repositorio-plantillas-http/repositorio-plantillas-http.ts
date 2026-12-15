import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ErrorApi, armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { EscrituraPlantillas } from '../../aplicacion/interfaces/escritura-plantillas';
import type { LecturaPlantillas } from '../../aplicacion/interfaces/lectura-plantillas';
import type { DatosPlantilla } from '../../dominio/plantilla/interfaces/datos-plantilla';
import type { Plantilla } from '../../dominio/plantilla/interfaces/plantilla';
import type { TipoPlantilla } from '../../dominio/plantilla/tipos/tipo-plantilla';
import type { VariablePlantilla } from '../../dominio/plantilla/interfaces/variable-plantilla';
import type { VersionPlantilla } from '../../dominio/plantilla/interfaces/version-plantilla';
import type { VistaPrevia } from '../../dominio/plantilla/interfaces/vista-previa';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { PlantillaPorDefectoApi } from './tipos/plantilla-por-defecto-api';

const RECURSO = 'plantillas-correo';
const ESTADO_NO_ENCONTRADO = 404;

// Adaptador HTTP de los puertos de plantillas (notificacion-service). La empresa sale del token: la ruta no lleva RUC.
// Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioPlantillasHttp implements LecturaPlantillas, EscrituraPlantillas {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina): Promise<Pagina<Plantilla>> {
    const params = Object.fromEntries(armarParametros(consulta));
    return firstValueFrom(this.http.get<Pagina<Plantilla>>(await this.base(), { params }));
  }

  async obtener(tipo: TipoPlantilla): Promise<Plantilla | null> {
    try {
      return await firstValueFrom(this.http.get<Plantilla>(await this.rutaTipo(tipo)));
    } catch (error) {
      if (error instanceof ErrorApi && error.estado === ESTADO_NO_ENCONTRADO) {
        return null;
      }
      throw error;
    }
  }

  async obtenerPorDefecto(tipo: TipoPlantilla): Promise<DatosPlantilla> {
    const ruta = `${await this.base()}/por-defecto/${encodeURIComponent(tipo)}`;
    const porDefecto = await firstValueFrom(this.http.get<PlantillaPorDefectoApi>(ruta));
    return { asunto: porDefecto.asunto, cuerpoHtml: porDefecto.cuerpoHtml, cuerpoTexto: porDefecto.cuerpoTexto ?? '', activa: true };
  }

  async listarHistorial(tipo: TipoPlantilla, consulta: ConsultaPagina): Promise<Pagina<VersionPlantilla>> {
    const params = Object.fromEntries(armarParametros(consulta));
    return firstValueFrom(this.http.get<Pagina<VersionPlantilla>>(`${await this.rutaTipo(tipo)}/historial`, { params }));
  }

  async listarVariables(): Promise<readonly VariablePlantilla[]> {
    return firstValueFrom(this.http.get<VariablePlantilla[]>(`${await this.base()}/variables`));
  }

  async armarVistaPrevia(tipo: TipoPlantilla, datos: DatosPlantilla): Promise<VistaPrevia> {
    const cuerpo = { tipoComprobante: tipo, asunto: datos.asunto, cuerpoHtml: datos.cuerpoHtml, cuerpoTexto: vacioANulo(datos.cuerpoTexto) };
    return firstValueFrom(this.http.post<VistaPrevia>(`${await this.base()}/vista-previa`, cuerpo));
  }

  async guardar(tipo: TipoPlantilla, datos: DatosPlantilla): Promise<void> {
    const cuerpo = { asunto: datos.asunto, cuerpoHtml: datos.cuerpoHtml, cuerpoTexto: vacioANulo(datos.cuerpoTexto), activa: datos.activa };
    await firstValueFrom(this.http.put<unknown>(await this.rutaTipo(tipo), cuerpo));
  }

  async eliminar(tipo: TipoPlantilla): Promise<void> {
    await firstValueFrom(this.http.delete<unknown>(await this.rutaTipo(tipo)));
  }

  private async base(): Promise<string> {
    const { apiNotificacionesUrl } = await obtenerConfiguracion();
    return `${apiNotificacionesUrl}/${RECURSO}`;
  }

  private async rutaTipo(tipo: TipoPlantilla): Promise<string> {
    return `${await this.base()}/${encodeURIComponent(tipo)}`;
  }
}

/** El cuerpo en texto vacío se envía como null: la API arma entonces el texto a partir del HTML. */
function vacioANulo(texto: string): string | null {
  return texto === '' ? null : texto;
}
