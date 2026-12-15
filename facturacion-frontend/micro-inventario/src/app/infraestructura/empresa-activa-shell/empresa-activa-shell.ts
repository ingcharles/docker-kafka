import { Injectable } from '@angular/core';
import type { EmpresaActiva } from '../../aplicacion/interfaces/empresa-activa';
import { obtenerCredencialEmpresa } from '../puente-shell/puente-shell';

// La empresa activa la elige el shell: el micro le pide su credencial y usa solo el RUC.
@Injectable()
export class EmpresaActivaShell implements EmpresaActiva {
  async obtenerRuc(): Promise<string | null> {
    return (await obtenerCredencialEmpresa())?.ruc ?? null;
  }
}
