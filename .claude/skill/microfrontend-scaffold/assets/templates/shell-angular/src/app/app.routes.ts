import { Routes, UrlMatcher, UrlSegment } from '@angular/router';
import { Home } from './home';
import { MfeHost } from './mfe-host';

// /orders/listado → mfe="orders", sub="listado" (llegan como inputs de MfeHost)
const mfeMatcher: UrlMatcher = (segments) =>
  segments.length
    ? {
        consumed: segments,
        posParams: {
          mfe: segments[0],
          sub: new UrlSegment(segments.slice(1).map((s) => s.path).join('/'), {}),
        },
      }
    : null;

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: Home },
  { matcher: mfeMatcher, component: MfeHost },
];
