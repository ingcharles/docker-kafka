import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ErrorApi, armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { EscrituraPlantillas, LecturaPlantillas } from '../../aplicacion/puertos';
import type {
  DatosPlantilla, Plantilla, TipoPlantilla, VariablePlantilla, VersionPlantilla, VistaPrevia,
} from '../../dominio/plantilla/plantilla';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RECURSO = 'plantillas-correo';
const ESTADO_NO_ENCONTRADO = 404;

/** Cuerpo de la plantilla por defecto: la API no manda `activa`. */
type PlantillaPorDefectoApi = Omit<DatosPlantilla, 'activa'>;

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
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/${RECURSO}`;
  }

  private async rutaTipo(tipo: TipoPlantilla): Promise<string> {
    return `${await this.base()}/${encodeURIComponent(tipo)}`;
  }
}

/** El cuerpo en texto vacío se envía como null: la API arma entonces el texto a partir del HTML. */
function vacioANulo(texto: string): string | null {
  return texto === '' ? null : texto;
}
