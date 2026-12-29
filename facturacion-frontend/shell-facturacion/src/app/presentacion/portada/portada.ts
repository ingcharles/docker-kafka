import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from '@facturacion-frontend/ui';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { contarPantallas, listarAccesosRapidos, obtenerRutaInicial } from '../../dominio/menu/menu';
import type { Sesion } from '../../dominio/sesion/interfaces/sesion';
import type { TarjetaModulo } from './interfaces/tarjeta-modulo';

const MAXIMO_ACCESOS = 4;

// Portada: la empresa activa y una tarjeta por módulo permitido, con accesos directos a sus primeras pantallas.
@Component({
  selector: 'app-portada',
  imports: [Icono, RouterLink],
  templateUrl: './portada.html',
})
export class Portada {
  protected readonly estado = inject(EstadoShell);
  protected readonly nombre = computed(() => (this.estado.sesion() as Sesion | null)?.usuario.nombre);
  protected readonly empresa = computed(() => {
    const ruc = this.estado.rucActivo();
    const activa = (this.estado.sesion() as Sesion | null)?.empresas?.find((e) => e.ruc === ruc);
    return activa?.razonSocial ?? activa?.ruc;
  });
  protected readonly tarjetas = computed<readonly TarjetaModulo[]>(() =>
    (this.estado.menu() ?? []).map((modulo) => {
      const pantallas = contarPantallas(modulo);
      const accesos = pantallas > 1 ? listarAccesosRapidos(modulo, MAXIMO_ACCESOS) : [];
      return {
        codigo: modulo.codigo,
        etiqueta: modulo.etiqueta,
        icono: modulo.icono,
        inicial: modulo.etiqueta.charAt(0).toUpperCase(),
        ruta: obtenerRutaInicial(modulo),
        resumen: pantallas > 1 ? `${pantallas} pantallas` : 'Abrir',
        accesos,
        restantes: accesos.length > 0 ? pantallas - accesos.length : 0,
      };
    }),
  );
}
