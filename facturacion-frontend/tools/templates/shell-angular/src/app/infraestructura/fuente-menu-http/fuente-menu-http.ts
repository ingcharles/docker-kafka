import { Injectable } from '@angular/core';
import { puede } from '@__PROJECT__/comun';
import type { FuenteMenu } from '../../aplicacion/interfaces/fuente-menu';
import { filtrarPorPermisos, leerItemsMenu } from '../../dominio/menu/menu';
import type { GrupoMenu } from '../../dominio/menu/interfaces/grupo-menu';
import type { ItemMenu } from '../../dominio/menu/interfaces/item-menu';
import { obtenerManifiesto } from '../cargador-micros/cargador-micros';

// Adaptador HTTP del puerto FuenteMenu: mfes.json + el menu.json de cada micro permitido.
// Solo se descarga el menú; el código del micro se descarga al abrirlo.
@Injectable()
export class FuenteMenuHttp implements FuenteMenu {
  async cargarGrupos(permisos: readonly string[]): Promise<GrupoMenu[]> {
    const manifiesto = await obtenerManifiesto();
    const permitidos = Object.entries(manifiesto).filter(([, entrada]) => puede(permisos, entrada.permission));
    return Promise.all(
      permitidos.map(async ([nombre, entrada]) => ({
        nombre,
        etiqueta: entrada.label,
        items: filtrarPorPermisos(await this.leerMenu(entrada.menu), permisos),
      })),
    );
  }

  private async leerMenu(url?: string): Promise<ItemMenu[]> {
    if (!url) {
      return [];
    }
    try {
      const respuesta = await fetch(url, { cache: 'no-store' });
      return respuesta.ok ? leerItemsMenu(((await respuesta.json()) as { items?: unknown }).items) : [];
    } catch {
      return []; // micro apagado: el módulo se muestra sin submenú
    }
  }
}
