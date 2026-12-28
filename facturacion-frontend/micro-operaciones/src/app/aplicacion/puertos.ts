// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { AccionesSagas } from './interfaces/acciones-sagas';
import type { CatalogosPasosSaga } from './interfaces/catalogos-pasos-saga';
import type { CatalogoEstadosSaga } from './interfaces/catalogo-estados-saga';
import type { LecturaSagas } from './interfaces/lectura-sagas';
import type { Shell } from './interfaces/shell';

export const LECTURA_SAGAS = new InjectionToken<LecturaSagas>('LecturaSagas');
export const ACCIONES_SAGAS = new InjectionToken<AccionesSagas>('AccionesSagas');
export const CATALOGO_ESTADOS_SAGA = new InjectionToken<CatalogoEstadosSaga>('CatalogoEstadosSaga');

export const CATALOGOS_PASOS_SAGA = new InjectionToken<CatalogosPasosSaga>('CatalogosPasosSaga');

export const SHELL = new InjectionToken<Shell>('Shell');
