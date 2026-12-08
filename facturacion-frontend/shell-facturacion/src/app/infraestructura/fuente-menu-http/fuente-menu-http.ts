import { Injectable, inject } from '@angular/core';
import { crearTraceparent, puede } from '@facturacion-frontend/comun';
import { ALMACEN_TOKEN, CONFIGURACION_SHELL, type AlmacenToken, type ConfiguracionShell, type FuenteMenu } from '../../aplicacion/puertos';
import { filtrarPorPermisos, leerItemsMenu, leerModulosDeApi, type GrupoMenu, type ItemMenu, type ResultadoMenu } from '../../dominio/menu/menu';
import { obtenerManifiesto, type Manifiesto } from '../cargador-micros/cargador-micros';

// Adaptador HTTP del puerto FuenteMenu. Con `rutaMenu` en la configuración, la estructura del menú (módulos, opciones,
// etiquetas, iconos, orden) y los permisos efectivos salen de la API (tablas modulo, opcion_menu y permisos); mfes.json
// solo dice dónde está el código de cada micro. Sin `rutaMenu`, el menú sale de mfes.json y del menu.json de cada micro.
// Solo se descarga el menú; el código del micro se descarga al abrirlo.
@Injectable()
export class FuenteMenuHttp implements FuenteMenu {
  private readonly configuracion = inject<ConfiguracionShell>(CONFIGURACION_SHELL);
  private readonly almacen = inject<AlmacenToken>(ALMACEN_TOKEN);

  async cargarGrupos(permisos: readonly string[], ruc?: string): Promise<ResultadoMenu> {
    const manifiesto = await obtenerManifiesto();
    if (this.configuracion.rutaMenu) {
      return this.cargarDesdeApi(manifiesto, this.configuracion.rutaMenu, ruc);
    }
    return { grupos: await this.cargarDesdeArchivos(manifiesto, permisos) };
  }

  private async cargarDesdeApi(manifiesto: Manifiesto, ruta: string, ruc?: string): Promise<ResultadoMenu> {
    const url = `${this.configuracion.apiUrl}${ruta}${ruc ? `?ruc=${encodeURIComponent(ruc)}` : ''}`;
    const respuesta = await fetch(url, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${this.almacen.leer() ?? ''}`, traceparent: crearTraceparent() },
    });
    if (!respuesta.ok) {
      throw new Error(`No se pudo cargar el menú (estado ${respuesta.status}).`);
    }
    const datos = (await respuesta.json()) as { permisos?: unknown };
    const permisos = Array.isArray(datos.permisos) ? datos.permisos.map(String) : [];
    // Un módulo de la base sin micro desplegado no se muestra: no habría código que cargar.
    const grupos = leerModulosDeApi(datos).filter((grupo) => grupo.nombre in manifiesto);
    return { grupos, permisos };
  }

  private async cargarDesdeArchivos(manifiesto: Manifiesto, permisos: readonly string[]): Promise<GrupoMenu[]> {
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
