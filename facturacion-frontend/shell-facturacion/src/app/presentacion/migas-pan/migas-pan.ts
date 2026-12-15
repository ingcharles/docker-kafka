import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { escucharMigas, pedirVolverALaRaiz } from '../../infraestructura/migas/migas';
import type { Miga } from '../../infraestructura/migas/interfaces/miga';
import type { Nivel } from './interfaces/nivel';

const SIN_MIGAS_DEL_MICRO = { micro: '', migas: [] as Miga[] };

// Inicio › Módulo › Pantalla (del menú) › niveles que añada el micro.
@Component({
  selector: 'app-migas-pan',
  imports: [RouterLink],
  templateUrl: './migas-pan.html',
})
export class MigasPan {
  private readonly router = inject(Router);
  private readonly estado = inject(EstadoShell);
  private readonly ruta = signal(this.quitarConsulta(this.router.url));
  private readonly delMicro = signal(SIN_MIGAS_DEL_MICRO);
  private readonly partes = computed(() => this.ruta().split('/').filter(Boolean));
  private readonly micro = computed(() => this.partes()[0] ?? '');

  protected readonly niveles = computed<Nivel[]>(() => {
    const grupo = this.estado.grupos()?.find((g) => g.nombre === this.micro());
    if (!grupo) {
      return [];
    }
    const subruta = this.partes().slice(1).join('/');
    const pantalla = grupo.items.find((i) => i.ruta === subruta);
    const niveles: Nivel[] = [
      { etiqueta: 'Inicio', ruta: '/' },
      { etiqueta: grupo.etiqueta, ruta: `/${grupo.nombre}` },
    ];
    if (pantalla) {
      niveles.push({ etiqueta: pantalla.etiqueta, ruta: `/${grupo.nombre}/${pantalla.ruta}` });
    }
    niveles[niveles.length - 1].esRaiz = true; // último nivel que conoce el shell
    const delMicro = this.delMicro();
    const extra = delMicro.micro === this.micro() ? delMicro.migas : [];
    return [...niveles, ...extra.map((m) => ({ etiqueta: m.etiqueta, enlace: m.enlace }))];
  });

  constructor() {
    // Al cambiar de pantalla se reinician (antes de que el micro cargue).
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      const siguiente = this.quitarConsulta(this.router.url);
      if (siguiente !== this.ruta()) {
        this.ruta.set(siguiente);
        this.delMicro.set(SIN_MIGAS_DEL_MICRO);
      }
    });
    inject(DestroyRef).onDestroy(escucharMigas((micro, migas) => this.delMicro.set({ micro, migas })));
  }

  protected volverALaRaiz(): void {
    pedirVolverALaRaiz(this.micro());
    this.delMicro.set(SIN_MIGAS_DEL_MICRO);
  }

  private quitarConsulta(url: string): string {
    return url.split(/[?#]/)[0];
  }
}
