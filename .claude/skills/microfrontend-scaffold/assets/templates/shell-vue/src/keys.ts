import type { InjectionKey, Ref } from 'vue';
import type { MenuGroup } from './menu';

// Módulos permitidos para el usuario (los comparten Layout, Home, MfeHost y Breadcrumbs).
export const GROUPS: InjectionKey<Ref<MenuGroup[] | null>> = Symbol('groups');
