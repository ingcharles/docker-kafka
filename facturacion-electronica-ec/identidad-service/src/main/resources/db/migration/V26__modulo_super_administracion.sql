-- Administración de la plataforma: lo que es global y solo toca el super administrador (catálogos del SRI, qué da cada rol y
-- el menú). Quién es super administrador lo define identidad.super-admin.emails; el rol SUPER_ADMIN no se asigna a una empresa:
-- el servicio lo suma al menú de esa persona. Las pantallas de roles y de menú salen de administracion-accesos.
insert into modulo (codigo, etiqueta, orden, icono) values
    ('super-administracion', 'Administración de la plataforma', 120, 'catalogo');

insert into permiso (codigo, modulo, accion, descripcion)
    select m.codigo || ':' || a.accion, m.codigo, a.accion,
           case a.accion when 'access' then 'Ver la administración de la plataforma'
                         when 'read' then 'Consultar la administración de la plataforma'
                         else 'Crear, cambiar o borrar en la administración de la plataforma' end
    from modulo m cross join (values ('access'), ('read'), ('write')) as a (accion)
    where m.codigo = 'super-administracion';

insert into rol (codigo, descripcion, sistema) values
    ('SUPER_ADMIN', 'Administra la plataforma: catálogos del SRI, permisos de los roles y menú. Lo definen los correos de super administrador del ambiente; no se asigna a una empresa', true);

insert into rol_permiso (rol, permiso)
    select 'SUPER_ADMIN', codigo from permiso where modulo = 'super-administracion';

insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('super-administracion', 'catalogos', 'Catálogos del SRI', 10, 'super-administracion:read', 'catalogo');

update opcion_menu set modulo = 'super-administracion', permiso = 'super-administracion:read', orden = 20
    where modulo = 'administracion-accesos' and ruta = 'roles';
update opcion_menu set modulo = 'super-administracion', permiso = 'super-administracion:read', orden = 30
    where modulo = 'administracion-accesos' and ruta = 'menu';

-- El módulo catalogos-sri nunca tuvo pantalla propia: los catálogos van en la administración de la plataforma.
delete from usuario_empresa_rol_permiso where permiso in (select codigo from permiso where modulo = 'catalogos-sri');
delete from rol_permiso where permiso in (select codigo from permiso where modulo = 'catalogos-sri');
delete from opcion_menu where modulo = 'catalogos-sri';
delete from permiso where modulo = 'catalogos-sri';
delete from modulo where codigo = 'catalogos-sri';
