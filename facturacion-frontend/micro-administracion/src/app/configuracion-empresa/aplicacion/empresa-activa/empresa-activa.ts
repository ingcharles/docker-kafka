import { Injectable, inject } from '@angular/core';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';
import { REPOSITORIO_EMPRESA } from '../puertos';

/** La empresa activa se pide una vez y la comparten las pantallas; `renovar` la vuelve a leer tras un cambio. */
@Injectable()
export class EmpresaActiva {
  private readonly repositorio = inject(REPOSITORIO_EMPRESA);
  private pendiente: Promise<Empresa | null> | undefined;

  obtener(): Promise<Empresa | null> {
    this.pendiente ??= this.repositorio.obtenerActiva().catch((error: unknown) => {
      this.pendiente = undefined;
      throw error;
    });
    return this.pendiente;
  }

  renovar(): Promise<Empresa | null> {
    this.pendiente = undefined;
    return this.obtener();
  }
}
