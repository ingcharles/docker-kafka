import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { RepositorioPerfil } from '../../aplicacion/interfaces/repositorio-perfil';
import type { CambioContrasena } from '../../dominio/cuenta/interfaces/cambio-contrasena';
import type { Perfil } from '../../dominio/cuenta/interfaces/perfil';
import type { PerfilEditable } from '../../dominio/cuenta/interfaces/perfil-editable';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RUTA = '/usuarios/me';
const RUTA_CONTRASENA = '/usuarios/me/password';

// Adaptador HTTP del puerto RepositorioPerfil. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioPerfilHttp implements RepositorioPerfil {
  private readonly http = inject(HttpClient);

  async obtener(): Promise<Perfil> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get<Perfil>(apiIdentidadUrl + RUTA));
  }

  async actualizar(datos: PerfilEditable): Promise<void> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.patch<unknown>(apiIdentidadUrl + RUTA, datos));
  }

  async cambiarContrasena(datos: CambioContrasena): Promise<void> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.patch<void>(apiIdentidadUrl + RUTA_CONTRASENA, datos));
  }
}
