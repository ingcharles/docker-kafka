// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { RepositorioEmpresas } from './interfaces/repositorio-empresas';
import type { RepositorioApiKeys } from './interfaces/repositorio-api-keys';
import type { RepositorioPerfil } from './interfaces/repositorio-perfil';
import type { RepositorioRoles } from './interfaces/repositorio-roles';
import type { Shell } from './interfaces/shell';

export const REPOSITORIO_EMPRESAS = new InjectionToken<RepositorioEmpresas>('RepositorioEmpresas');
export const REPOSITORIO_API_KEYS = new InjectionToken<RepositorioApiKeys>('RepositorioApiKeys');

export const REPOSITORIO_ROLES = new InjectionToken<RepositorioRoles>('RepositorioRoles');
export const REPOSITORIO_PERFIL = new InjectionToken<RepositorioPerfil>('RepositorioPerfil');

export const SHELL = new InjectionToken<Shell>('Shell');
