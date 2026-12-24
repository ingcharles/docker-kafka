import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  CATALOGO_TARIFAS, CATALOGO_TIPOS_ITEM, CATALOGO_TIPOS_MOVIMIENTO, CATALOGO_UNIDADES_MEDIDA, EMPRESA_ACTIVA, ESCRITURA_BODEGAS, ESCRITURA_CATEGORIAS, ESCRITURA_ITEMS, ESCRITURA_KARDEX, LECTURA_BODEGAS, LECTURA_CATEGORIAS,
  LECTURA_ITEMS, LECTURA_KARDEX, SHELL,
} from './aplicacion/puertos';
import { CatalogoTarifasHttp } from './infraestructura/catalogo-tarifas-http/catalogo-tarifas-http';
import { CatalogoUnidadesMedidaHttp } from './infraestructura/catalogo-unidades-medida-http/catalogo-unidades-medida-http';
import { CatalogoTiposItemHttp } from './infraestructura/catalogo-tipos-item-http/catalogo-tipos-item-http';
import { CatalogoTiposMovimientoHttp } from './infraestructura/catalogo-tipos-movimiento-http/catalogo-tipos-movimiento-http';
import { EmpresaActivaShell } from './infraestructura/empresa-activa-shell/empresa-activa-shell';
import { interceptorAutenticacion, interceptorErrores, interceptorTrazas } from './infraestructura/interceptores/interceptores';
import { ManejadorErrores } from './infraestructura/manejador-errores/manejador-errores';
import { ShellNavegador } from './infraestructura/puente-shell/puente-shell';
import { RepositorioBodegasHttp } from './infraestructura/repositorio-bodegas-http/repositorio-bodegas-http';
import { RepositorioCategoriasHttp } from './infraestructura/repositorio-categorias-http/repositorio-categorias-http';
import { RepositorioItemsHttp } from './infraestructura/repositorio-items-http/repositorio-items-http';
import { RepositorioKardexHttp } from './infraestructura/repositorio-kardex-http/repositorio-kardex-http';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, interceptorAutenticacion, interceptorErrores])),
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    RepositorioItemsHttp,
    RepositorioCategoriasHttp,
    RepositorioKardexHttp,
    RepositorioBodegasHttp,
    { provide: LECTURA_ITEMS, useExisting: RepositorioItemsHttp },
    { provide: ESCRITURA_ITEMS, useExisting: RepositorioItemsHttp },
    { provide: LECTURA_CATEGORIAS, useExisting: RepositorioCategoriasHttp },
    { provide: ESCRITURA_CATEGORIAS, useExisting: RepositorioCategoriasHttp },
    { provide: LECTURA_BODEGAS, useExisting: RepositorioBodegasHttp },
    { provide: ESCRITURA_BODEGAS, useExisting: RepositorioBodegasHttp },
    { provide: LECTURA_KARDEX, useExisting: RepositorioKardexHttp },
    { provide: ESCRITURA_KARDEX, useExisting: RepositorioKardexHttp },
    { provide: CATALOGO_TARIFAS, useClass: CatalogoTarifasHttp },
    { provide: CATALOGO_UNIDADES_MEDIDA, useClass: CatalogoUnidadesMedidaHttp },
    { provide: CATALOGO_TIPOS_ITEM, useClass: CatalogoTiposItemHttp },
    { provide: CATALOGO_TIPOS_MOVIMIENTO, useClass: CatalogoTiposMovimientoHttp },
    { provide: EMPRESA_ACTIVA, useClass: EmpresaActivaShell },
    { provide: SHELL, useClass: ShellNavegador },
  ],
};
