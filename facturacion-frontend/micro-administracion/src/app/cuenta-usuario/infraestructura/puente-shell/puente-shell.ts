import { Injectable } from '@angular/core';
import { emitir, pedir } from '@facturacion-frontend/ui';
import type { Shell } from '../../aplicacion/interfaces/shell';

// Puente con el shell por eventos del navegador (contrato en references/contrato.md). Los eventos y la espera de la
// credencial están en `ui` (núcleo compartido); aquí solo queda lo propio del módulo. Sin shell (npm run dev:solo) todo devuelve null.
const MICRO = 'cuenta-usuario';

@Injectable()
export class ShellNavegador implements Shell {
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return pedir<readonly string[]>('mfe:permissions-request');
  }

  navegar(ruta: string): void {
    emitir('mfe:navigate', { mfe: MICRO, path: ruta });
  }

  ponerMigas(migas: readonly { label: string; href?: string }[]): void {
    emitir('mfe:breadcrumb', { mfe: MICRO, items: migas });
  }

  avisarPerfilActualizado(nombre: string): void {
    emitir('mfe:profile-updated', { nombre });
  }
}
