import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { EscrituraClientes } from '../../aplicacion/interfaces/escritura-clientes';
import type { LecturaClientes } from '../../aplicacion/interfaces/lectura-clientes';
import type { Cliente } from '../../dominio/cliente/interfaces/cliente';
import type { DatosCliente } from '../../dominio/cliente/interfaces/datos-cliente';
import type { FiltrosClientes } from '../../dominio/cliente/interfaces/filtros-clientes';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RECURSO = 'clientes';
const SUFIJO_ESTADO = 'estado';

function vaciarANulo(valor: string): string | null {
  const recortado = valor.trim();
  return recortado === '' ? null : recortado;
}

/** Lo común de crear y actualizar; la identificación solo va al crear. */
function armarCuerpo(datos: DatosCliente) {
  return {
    tipoIdentificacion: datos.tipoIdentificacion,
    razonSocial: datos.razonSocial.trim(),
    correo: vaciarANulo(datos.correo),
    direccion: vaciarANulo(datos.direccion),
    telefono: vaciarANulo(datos.telefono),
  };
}

// Adaptador HTTP de los clientes (comprobantes-service). La empresa la fija el token de la empresa activa.
@Injectable()
export class RepositorioClientesHttp implements LecturaClientes, EscrituraClientes {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina, filtros: FiltrosClientes): Promise<Pagina<Cliente>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<Cliente>>(await this.base(), { params }));
  }

  async crear(datos: DatosCliente): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(await this.base(), { ...armarCuerpo(datos), identificacion: datos.identificacion.trim() }));
  }

  async actualizar(id: string, datos: DatosCliente): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(`${await this.base()}/${encodeURIComponent(id)}`, armarCuerpo(datos)));
  }

  async cambiarEstado(id: string, activo: boolean): Promise<void> {
    await firstValueFrom(this.http.patch<unknown>(`${await this.base()}/${encodeURIComponent(id)}/${SUFIJO_ESTADO}`, { activo }));
  }

  private async base(): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/${RECURSO}`;
  }
}
