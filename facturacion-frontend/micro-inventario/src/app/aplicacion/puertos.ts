// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños: lectura y escritura separadas.
import { InjectionToken } from '@angular/core';
import type { LecturaItems } from './interfaces/lectura-items';
import type { EscrituraItems } from './interfaces/escritura-items';
import type { LecturaCategorias } from './interfaces/lectura-categorias';
import type { EscrituraCategorias } from './interfaces/escritura-categorias';
import type { LecturaBodegas } from './interfaces/lectura-bodegas';
import type { EscrituraBodegas } from './interfaces/escritura-bodegas';
import type { LecturaKardex } from './interfaces/lectura-kardex';
import type { EscrituraKardex } from './interfaces/escritura-kardex';
import type { CatalogoTarifas } from './interfaces/catalogo-tarifas';
import type { CatalogoUnidadesMedida } from './interfaces/catalogo-unidades-medida';
import type { CatalogoTiposItem } from './interfaces/catalogo-tipos-item';
import type { CatalogoTiposMovimiento } from './interfaces/catalogo-tipos-movimiento';
import type { EmpresaActiva } from './interfaces/empresa-activa';
import type { Shell } from './interfaces/shell';

export const LECTURA_ITEMS = new InjectionToken<LecturaItems>('LecturaItems');
export const ESCRITURA_ITEMS = new InjectionToken<EscrituraItems>('EscrituraItems');
export const LECTURA_CATEGORIAS = new InjectionToken<LecturaCategorias>('LecturaCategorias');
export const ESCRITURA_CATEGORIAS = new InjectionToken<EscrituraCategorias>('EscrituraCategorias');
export const LECTURA_BODEGAS = new InjectionToken<LecturaBodegas>('LecturaBodegas');
export const ESCRITURA_BODEGAS = new InjectionToken<EscrituraBodegas>('EscrituraBodegas');
export const LECTURA_KARDEX = new InjectionToken<LecturaKardex>('LecturaKardex');
export const ESCRITURA_KARDEX = new InjectionToken<EscrituraKardex>('EscrituraKardex');
export const CATALOGO_TARIFAS = new InjectionToken<CatalogoTarifas>('CatalogoTarifas');
export const CATALOGO_UNIDADES_MEDIDA = new InjectionToken<CatalogoUnidadesMedida>('CatalogoUnidadesMedida');
export const CATALOGO_TIPOS_ITEM = new InjectionToken<CatalogoTiposItem>('CatalogoTiposItem');
export const CATALOGO_TIPOS_MOVIMIENTO = new InjectionToken<CatalogoTiposMovimiento>('CatalogoTiposMovimiento');
export const EMPRESA_ACTIVA = new InjectionToken<EmpresaActiva>('EmpresaActiva');

export const SHELL = new InjectionToken<Shell>('Shell');
