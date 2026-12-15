import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { RepositorioRegistros } from '../../aplicacion/interfaces/repositorio-registros';
import type { Registro } from '../../dominio/registro/interfaces/registro';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RUTA = '/registros';

// Adaptador HTTP del puerto RepositorioRegistros. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioRegistrosHttp implements RepositorioRegistros {
  private readonly http = inject(HttpClient);

  async listar(): Promise<Registro[]> {
    const { apiUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get<Registro[]>(apiUrl + RUTA));
  }

  async crear(nombre: string): Promise<Registro> {
    const { apiUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.post<Registro>(apiUrl + RUTA, { nombre }));
  }
}
