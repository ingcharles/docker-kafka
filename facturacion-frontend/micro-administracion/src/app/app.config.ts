import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  crearInterceptorAutenticacion,
  type ElegirCredencial,
  interceptorErrores,
  interceptorTrazas,
  ManejadorErrores,
  NOMBRE_MICRO,
} from '@facturacion-frontend/ui';
import { CATALOGO_AMBIENTES, CATALOGO_COLORES_INTERFAZ, CATALOGO_ANCHOS_TICKET, CATALOGO_COLORES_RIDE, CATALOGO_TIPOS_ESTABLECIMIENTO, CATALOGO_REGIMENES_RIMPE, REPOSITORIO_CERTIFICADO, REPOSITORIO_EMPRESA, REPOSITORIO_ESTABLECIMIENTOS, REPOSITORIO_MI_PLAN, SHELL as SHELL_CONFIGURACION_EMPRESA } from './configuracion-empresa/aplicacion/puertos';
import { ShellNavegador as ShellNavegadorConfiguracionEmpresa } from './configuracion-empresa/infraestructura/puente-shell/puente-shell';
import { CatalogoAmbientesHttp } from './configuracion-empresa/infraestructura/catalogo-ambientes-http/catalogo-ambientes-http';
import { CatalogoRegimenesRimpeHttp } from './configuracion-empresa/infraestructura/catalogo-regimenes-rimpe-http/catalogo-regimenes-rimpe-http';
import { RepositorioCertificadoHttp } from './configuracion-empresa/infraestructura/repositorio-certificado-http/repositorio-certificado-http';
import { RepositorioEmpresaHttp } from './configuracion-empresa/infraestructura/repositorio-empresa-http/repositorio-empresa-http';
import { RepositorioEstablecimientosHttp } from './configuracion-empresa/infraestructura/repositorio-establecimientos-http/repositorio-establecimientos-http';
import { RepositorioMiPlanHttp } from './configuracion-empresa/infraestructura/repositorio-mi-plan-http/repositorio-mi-plan-http';
import { CATALOGO_TIPOS_COMPROBANTE, ESCRITURA_PLANTILLAS, LECTURA_PLANTILLAS, SHELL as SHELL_PLANTILLAS_CORREO } from './plantillas-correo/aplicacion/puertos';
import { CatalogoTiposComprobanteHttp } from './plantillas-correo/infraestructura/catalogo-tipos-comprobante-http/catalogo-tipos-comprobante-http';
import { ShellNavegador as ShellNavegadorPlantillasCorreo } from './plantillas-correo/infraestructura/puente-shell/puente-shell';
import { RepositorioPlantillasHttp } from './plantillas-correo/infraestructura/repositorio-plantillas-http/repositorio-plantillas-http';
import { CatalogoTiposEstablecimientoHttp } from './configuracion-empresa/infraestructura/catalogo-tipos-establecimiento-http/catalogo-tipos-establecimiento-http';
import { CatalogoColoresRideHttp } from './configuracion-empresa/infraestructura/catalogo-colores-ride-http/catalogo-colores-ride-http';
import { CatalogoAnchosTicketHttp } from './configuracion-empresa/infraestructura/catalogo-anchos-ticket-http/catalogo-anchos-ticket-http';
import { CatalogoColoresInterfazHttp } from './configuracion-empresa/infraestructura/catalogo-colores-interfaz-http/catalogo-colores-interfaz-http';
import { CatalogoEfectosPermisoHttp } from './administracion-accesos/infraestructura/catalogo-efectos-permiso-http/catalogo-efectos-permiso-http';
import { CATALOGO_EFECTOS_PERMISO, REPOSITORIO_CATALOGO, REPOSITORIO_EXCEPCIONES, REPOSITORIO_MIEMBROS, REPOSITORIO_SEDES, SHELL as SHELL_ADMINISTRACION_ACCESOS } from './administracion-accesos/aplicacion/puertos';
import { ShellNavegador as ShellNavegadorAdministracionAccesos } from './administracion-accesos/infraestructura/puente-shell/puente-shell';
import { RepositorioCatalogoHttp } from './administracion-accesos/infraestructura/repositorio-catalogo-http/repositorio-catalogo-http';
import { RepositorioExcepcionesHttp } from './administracion-accesos/infraestructura/repositorio-excepciones-http/repositorio-excepciones-http';
import { RepositorioMiembrosHttp } from './administracion-accesos/infraestructura/repositorio-miembros-http/repositorio-miembros-http';
import { RepositorioSedesHttp } from './administracion-accesos/infraestructura/repositorio-sedes-http/repositorio-sedes-http';
import { REPOSITORIO_API_KEYS, REPOSITORIO_EMPRESAS, REPOSITORIO_PERFIL, REPOSITORIO_ROLES, SHELL as SHELL_CUENTA_USUARIO } from './cuenta-usuario/aplicacion/puertos';
import { ShellNavegador as ShellNavegadorCuentaUsuario } from './cuenta-usuario/infraestructura/puente-shell/puente-shell';
import { RepositorioApiKeysHttp } from './cuenta-usuario/infraestructura/repositorio-api-keys-http/repositorio-api-keys-http';
import { RepositorioRolesHttp } from './cuenta-usuario/infraestructura/repositorio-roles-http/repositorio-roles-http';
import { RepositorioEmpresasHttp } from './cuenta-usuario/infraestructura/repositorio-empresas-http/repositorio-empresas-http';
import { RepositorioPerfilHttp } from './cuenta-usuario/infraestructura/repositorio-perfil-http/repositorio-perfil-http';
import { obtenerConfiguracion } from './administracion-accesos/infraestructura/configuracion/configuracion';

const MICRO = 'administracion';

// Cada petición lleva el token que le toca: el de la sesión para la API de identidad y el de la empresa activa para las demás.
const elegirCredencial: ElegirCredencial = async (url) => {
  const { apiIdentidadUrl } = await obtenerConfiguracion();
  return url.startsWith(apiIdentidadUrl) ? 'sesion' : 'empresa';
};

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación. Cada módulo del menú que atiende
// el micro es un corte (src/app/<modulo>) con sus cuatro capas.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, crearInterceptorAutenticacion(elegirCredencial), interceptorErrores])),
    { provide: NOMBRE_MICRO, useValue: MICRO },
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    // configuracion-empresa
    { provide: REPOSITORIO_EMPRESA, useClass: RepositorioEmpresaHttp },
    { provide: CATALOGO_TIPOS_ESTABLECIMIENTO, useClass: CatalogoTiposEstablecimientoHttp },
    { provide: CATALOGO_COLORES_RIDE, useClass: CatalogoColoresRideHttp },
    { provide: CATALOGO_ANCHOS_TICKET, useClass: CatalogoAnchosTicketHttp },
    { provide: CATALOGO_COLORES_INTERFAZ, useClass: CatalogoColoresInterfazHttp },
    { provide: CATALOGO_AMBIENTES, useClass: CatalogoAmbientesHttp },
    { provide: CATALOGO_REGIMENES_RIMPE, useClass: CatalogoRegimenesRimpeHttp },
    { provide: REPOSITORIO_ESTABLECIMIENTOS, useClass: RepositorioEstablecimientosHttp },
    { provide: REPOSITORIO_CERTIFICADO, useClass: RepositorioCertificadoHttp },
    { provide: REPOSITORIO_MI_PLAN, useClass: RepositorioMiPlanHttp },
    { provide: SHELL_CONFIGURACION_EMPRESA, useClass: ShellNavegadorConfiguracionEmpresa },
    // plantillas-correo
    RepositorioPlantillasHttp,
    { provide: LECTURA_PLANTILLAS, useExisting: RepositorioPlantillasHttp },
    { provide: ESCRITURA_PLANTILLAS, useExisting: RepositorioPlantillasHttp },
    { provide: CATALOGO_TIPOS_COMPROBANTE, useClass: CatalogoTiposComprobanteHttp },
    { provide: SHELL_PLANTILLAS_CORREO, useClass: ShellNavegadorPlantillasCorreo },
    // administracion-accesos
    { provide: REPOSITORIO_MIEMBROS, useClass: RepositorioMiembrosHttp },
    { provide: REPOSITORIO_EXCEPCIONES, useClass: RepositorioExcepcionesHttp },
    { provide: CATALOGO_EFECTOS_PERMISO, useClass: CatalogoEfectosPermisoHttp },
    { provide: REPOSITORIO_CATALOGO, useClass: RepositorioCatalogoHttp },
    { provide: REPOSITORIO_SEDES, useClass: RepositorioSedesHttp },
    { provide: SHELL_ADMINISTRACION_ACCESOS, useClass: ShellNavegadorAdministracionAccesos },
    // cuenta-usuario
    { provide: REPOSITORIO_EMPRESAS, useClass: RepositorioEmpresasHttp },
    { provide: REPOSITORIO_API_KEYS, useClass: RepositorioApiKeysHttp },
    { provide: REPOSITORIO_ROLES, useClass: RepositorioRolesHttp },
    { provide: REPOSITORIO_PERFIL, useClass: RepositorioPerfilHttp },
    { provide: SHELL_CUENTA_USUARIO, useClass: ShellNavegadorCuentaUsuario },
  ],
};
