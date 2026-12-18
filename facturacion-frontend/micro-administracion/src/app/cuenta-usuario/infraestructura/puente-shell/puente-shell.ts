import { Injectable } from '@angular/core';
import { emitir, obtenerCredencialEmpresa, pedir } from '@facturacion-frontend/ui';
import type { Shell } from '../../aplicacion/interfaces/shell';

// Puente con el shell por eventos del navegador (contrato en references/contrato.md). Los eventos y la espera de la
// credencial están en `ui` (núcleo compartido); aquí solo queda lo propio del módulo. Sin shell (npm run dev:solo) todo devuelve null.
const MICRO = 'cuenta-usuario';

@Injectable()
export class ShellNavegador implements Shell {
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return pedir<readonly string[]>('mfe:permissions-request');
  }

  /** El shell responde con la empresa activa y su token; aquí solo interesa el RUC (el token de sesión basta en esta API). */
  async obtenerEmpresaActiva(): Promise<string | null> {
    return (await obtenerCredencialEmpresa())?.ruc ?? null;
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
