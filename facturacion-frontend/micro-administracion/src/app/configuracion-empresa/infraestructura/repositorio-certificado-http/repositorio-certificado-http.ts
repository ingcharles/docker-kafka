import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ErrorApi } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioCertificado } from '../../aplicacion/interfaces/repositorio-certificado';
import type { Certificado } from '../../dominio/certificado/interfaces/certificado';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const ESTADO_NO_ENCONTRADO = 404;

// Adaptador HTTP del puerto RepositorioCertificado. Los archivos van como multipart; la API nunca devuelve el .p12 ni
// su contraseña. El tipo y tamaño del logo llegan con los datos de la empresa.
@Injectable()
export class RepositorioCertificadoHttp implements RepositorioCertificado {
  private readonly http = inject(HttpClient);

  obtener(empresaId: string): Promise<Certificado | null> {
    return this.ausenteSiNoExiste(async () => firstValueFrom(this.http.get<Certificado>(await this.ruta(empresaId, 'certificado'))));
  }

  async subir(empresaId: string, archivo: File, contrasena: string): Promise<void> {
    const formulario = new FormData();
    formulario.append('archivo', archivo, archivo.name);
    formulario.append('contrasena', contrasena);
    await firstValueFrom(this.http.post<unknown>(await this.ruta(empresaId, 'certificado'), formulario));
  }

  async revocar(empresaId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(await this.ruta(empresaId, 'certificado')));
  }

  async subirLogo(empresaId: string, archivo: File): Promise<void> {
    const formulario = new FormData();
    formulario.append('archivo', archivo, archivo.name);
    await firstValueFrom(this.http.post<unknown>(await this.ruta(empresaId, 'logo'), formulario));
  }

  async eliminarLogo(empresaId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(await this.ruta(empresaId, 'logo')));
  }

  /** Que no exista es un estado normal (empresa nueva), no un error. */
  private async ausenteSiNoExiste<T>(leer: () => Promise<T>): Promise<T | null> {
    try {
      return await leer();
    } catch (error) {
      if (error instanceof ErrorApi && error.estado === ESTADO_NO_ENCONTRADO) {
        return null;
      }
      throw error;
    }
  }

  private async ruta(empresaId: string, recurso: string): Promise<string> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    return `${apiEmpresasUrl}/${encodeURIComponent(empresaId)}/${recurso}`;
  }
}
