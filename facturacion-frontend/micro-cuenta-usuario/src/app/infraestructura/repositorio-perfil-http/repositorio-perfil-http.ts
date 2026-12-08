import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { RepositorioPerfil } from '../../aplicacion/puertos';
import type { CambioContrasena, Perfil, PerfilEditable } from '../../dominio/cuenta/cuenta';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RUTA = '/usuarios/me';
const RUTA_CONTRASENA = '/usuarios/me/password';

// Adaptador HTTP del puerto RepositorioPerfil. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioPerfilHttp implements RepositorioPerfil {
  private readonly http = inject(HttpClient);

  async obtener(): Promise<Perfil> {
    const { apiUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get<Perfil>(apiUrl + RUTA));
  }

  async actualizar(datos: PerfilEditable): Promise<void> {
    const { apiUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.patch<unknown>(apiUrl + RUTA, datos));
  }

  async cambiarContrasena(datos: CambioContrasena): Promise<void> {
    const { apiUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.patch<void>(apiUrl + RUTA_CONTRASENA, datos));
  }
}
