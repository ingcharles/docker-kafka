-- Opciones del menú que solo sirven a quien pertenece a alguna empresa: se ocultan a quien no tiene ninguna (por ejemplo,
-- el super administrador de la plataforma). Los permisos y las rutas no cambian.
alter table opcion_menu add column requiere_empresa boolean not null default false;

comment on column opcion_menu.requiere_empresa is 'true: la opción solo aparece a usuarios que pertenecen a alguna empresa.';

update opcion_menu set requiere_empresa = true
where codigo in ('cuenta-usuario.api-keys', 'cuenta-usuario.empresas');
