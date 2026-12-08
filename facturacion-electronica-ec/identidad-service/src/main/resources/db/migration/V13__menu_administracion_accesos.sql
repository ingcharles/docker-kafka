-- 1) Iconos del menú desde la base: cada módulo y cada opción dicen qué icono llevan. El valor es el nombre de un icono de
--    la librería ui del frontend (ver, editar, empresa, llave…); si una opción no tiene icono usa el de su módulo.
alter table modulo add column icono varchar(40);
alter table opcion_menu add column icono varchar(40);

comment on column modulo.icono is 'Nombre del icono del módulo en el menú (catálogo de iconos de la librería ui del frontend); vacío = sin icono.';
comment on column opcion_menu.icono is 'Nombre del icono de la pantalla en el menú; vacío = usa el icono de su módulo.';

update modulo set icono = case codigo
    when 'cuenta-usuario' then 'usuario'
    when 'configuracion-empresa' then 'empresa'
    when 'inventario' then 'inventario'
    when 'clientes' then 'clientes'
    when 'emision-comprobantes' then 'factura'
    when 'consulta-comprobantes' then 'buscar'
    when 'reportes' then 'reportes'
    when 'plantillas-correo' then 'correo'
    when 'operaciones-sri' then 'sri'
    when 'catalogos-sri' then 'catalogo'
    when 'administracion-accesos' then 'permisos'
end;

update opcion_menu set icono = case ruta
    when 'empresas' then 'empresa'
    when 'api-keys' then 'llave'
    when 'perfil' then 'usuario'
end
where modulo = 'cuenta-usuario';

-- 2) Pantallas del micro administracion-accesos: el ADMIN de una empresa gestiona sus personas y las excepciones de cada
--    una. Cambiar lo que da cada rol es de toda la plataforma y lo valida la API (solo super administrador), aunque la
--    pantalla de roles se pueda consultar con administracion-accesos:read.
insert into rol_permiso (id, rol, permiso)
    select generar_uuid_v7(), 'ADMIN', codigo from permiso where modulo = 'administracion-accesos'
    on conflict (rol, permiso) do nothing;

insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('administracion-accesos', 'personas', 'Personas y permisos', 10, 'administracion-accesos:read', 'clientes'),
    ('administracion-accesos', 'roles', 'Roles y permisos', 20, 'administracion-accesos:read', 'permisos');
