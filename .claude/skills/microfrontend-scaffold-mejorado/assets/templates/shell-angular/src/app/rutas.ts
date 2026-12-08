import { type Routes, type UrlMatcher, UrlSegment } from '@angular/router';
import { ContenedorMicro } from './presentacion/contenedor-micro/contenedor-micro';
import { Portada } from './presentacion/portada/portada';

// /ventas/listado → micro="ventas", pantalla="listado" (llegan como inputs de ContenedorMicro).
const coincidirMicro: UrlMatcher = (segmentos) =>
  segmentos.length
    ? {
        consumed: segmentos,
        posParams: {
          micro: segmentos[0],
          pantalla: new UrlSegment(segmentos.slice(1).map((s) => s.path).join('/'), {}),
        },
      }
    : null;

export const rutas: Routes = [
  { path: '', pathMatch: 'full', component: Portada },
  { matcher: coincidirMicro, component: ContenedorMicro },
];
