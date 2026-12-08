-- Accesos y menú de la plataforma, en base de datos. Reemplaza a los menu.json de cada micro y a la tabla permisosPorRol
-- del shell. No duplica lo que ya existe: la pertenencia (usuario + empresa + rol + alcance) sigue en usuario_empresa_rol,
-- y su columna rol pasa a apuntar al catálogo de roles. Solo se agregan el catálogo y las excepciones.

create table modulo (
    codigo   varchar(40) primary key,
    etiqueta varchar(80) not null,
    orden    integer     not null
);

comment on table modulo is 'Módulos del frontend (un micro por módulo). La URL del micro es de despliegue y sigue en mfes.json del shell.';
comment on column modulo.codigo is 'Código del módulo, igual al de su micro: cuenta-usuario, inventario, emision-comprobantes...';
comment on column modulo.orden is 'Posición del módulo en el menú.';

create table permiso (
    codigo      varchar(60) primary key,
    modulo      varchar(40) not null references modulo (codigo),
    accion      varchar(10) not null check (accion in ('access', 'read', 'write')),
    descripcion varchar(200) not null,
    constraint uq_permiso_modulo_accion unique (modulo, accion),
    constraint ck_permiso_codigo check (codigo = modulo || ':' || accion)
);

comment on table permiso is 'Catálogo de permisos: access (ve el módulo), read (consulta) y write (crea, cambia o borra). Se escribe modulo:accion.';

create table opcion_menu (
    id       uuid primary key,
    modulo   varchar(40) not null references modulo (codigo),
    ruta     varchar(60) not null,
    etiqueta varchar(80) not null,
    orden    integer     not null,
    permiso  varchar(60) not null references permiso (codigo),
    constraint uq_opcion_menu_modulo_ruta unique (modulo, ruta)
);

comment on table opcion_menu is 'Pantallas de cada módulo que aparecen en el menú; solo las ve quien tiene el permiso indicado.';
comment on column opcion_menu.ruta is 'Segmento de la URL dentro del módulo: /<modulo>/<ruta>.';

create table rol (
    codigo      varchar(20) primary key,
    descripcion varchar(200) not null,
    sistema     boolean      not null
);

comment on table rol is 'Roles. USUARIO es la base de toda persona autenticada (su cuenta); los demás se asignan por empresa en usuario_empresa_rol.';
comment on column rol.sistema is 'true = lo usa el código (no se puede borrar).';

create table rol_permiso (
    rol     varchar(20) not null references rol (codigo),
    permiso varchar(60) not null references permiso (codigo),
    primary key (rol, permiso)
);

comment on table rol_permiso is 'Permisos que da cada rol por defecto.';

create table miembro_permiso (
    miembro_id uuid        not null references usuario_empresa_rol (id) on delete cascade,
    permiso    varchar(60) not null references permiso (codigo),
    efecto     varchar(10) not null check (efecto in ('CONCEDER', 'DENEGAR')),
    primary key (miembro_id, permiso)
);

comment on table miembro_permiso is 'Excepciones sobre el rol de una persona en una empresa (la fila de usuario_empresa_rol): CONCEDER agrega un permiso y DENEGAR lo quita.';

insert into modulo (codigo, etiqueta, orden) values
    ('cuenta-usuario', 'Mi cuenta', 10),
    ('configuracion-empresa', 'Configuración de la empresa', 20),
    ('inventario', 'Inventario', 30),
    ('clientes', 'Clientes', 40),
    ('emision-comprobantes', 'Emisión de comprobantes', 50),
    ('consulta-comprobantes', 'Consulta de comprobantes', 60),
    ('reportes', 'Reportes', 70),
    ('plantillas-correo', 'Plantillas de correo', 80),
    ('operaciones-sri', 'Operaciones SRI', 90),
    ('catalogos-sri', 'Catálogos SRI', 100),
    ('administracion-accesos', 'Accesos y menú', 110);

insert into permiso (codigo, modulo, accion, descripcion)
    select m.codigo || ':' || a.accion, m.codigo, a.accion,
           case a.accion when 'access' then 'Ver el módulo ' || lower(m.etiqueta)
                         when 'read' then 'Consultar en ' || lower(m.etiqueta)
                         else 'Crear, cambiar o borrar en ' || lower(m.etiqueta) end
    from modulo m cross join (values ('access'), ('read'), ('write')) as a (accion);

insert into opcion_menu (id, modulo, ruta, etiqueta, orden, permiso) values
    (gen_random_uuid(), 'cuenta-usuario', 'empresas', 'Mis empresas', 10, 'cuenta-usuario:read'),
    (gen_random_uuid(), 'cuenta-usuario', 'api-keys', 'Api-keys', 20, 'cuenta-usuario:read'),
    (gen_random_uuid(), 'cuenta-usuario', 'perfil', 'Mi perfil', 30, 'cuenta-usuario:read');

insert into rol (codigo, descripcion, sistema) values
    ('USUARIO', 'Base de toda persona autenticada: su propia cuenta', true),
    ('LECTURA', 'Solo consulta', true),
    ('OPERADOR', 'Emite comprobantes y maneja inventario y clientes', true),
    ('ADMIN', 'Todo lo de la empresa, incluida la gestión de personas y api-keys', true);

-- Antes de apuntar las columnas al catálogo, se verifica que no haya roles fuera de él.
alter table usuario_empresa_rol add constraint fk_usuario_empresa_rol_rol foreign key (rol) references rol (codigo);
alter table api_key add constraint fk_api_key_rol foreign key (rol) references rol (codigo);

-- Permisos por rol: lo que antes decía permisosPorRol en config.json del shell.
insert into rol_permiso (rol, permiso)
    select 'USUARIO', codigo from permiso where modulo = 'cuenta-usuario';

insert into rol_permiso (rol, permiso)
    select 'LECTURA', codigo from permiso
    where modulo in ('consulta-comprobantes', 'inventario', 'clientes', 'reportes', 'configuracion-empresa')
      and accion in ('access', 'read');

insert into rol_permiso (rol, permiso)
    select 'OPERADOR', codigo from permiso
    where (modulo in ('emision-comprobantes') )
       or (modulo = 'consulta-comprobantes' and accion in ('access', 'read', 'write'))
       or (modulo in ('inventario', 'clientes') and accion in ('access', 'read', 'write'))
       or (modulo in ('reportes', 'configuracion-empresa') and accion in ('access', 'read'));

insert into rol_permiso (rol, permiso)
    select 'ADMIN', codigo from permiso
    where modulo in ('consulta-comprobantes', 'emision-comprobantes', 'inventario', 'clientes', 'configuracion-empresa',
                     'plantillas-correo', 'catalogos-sri', 'operaciones-sri')
       or (modulo = 'reportes' and accion in ('access', 'read'));

comment on column modulo.etiqueta is 'Nombre del módulo tal como se muestra en el menú.';
comment on column permiso.codigo is 'Permiso en la forma modulo:accion; es lo que viaja al frontend y lo que valida cada pantalla.';
comment on column permiso.modulo is 'Módulo al que pertenece el permiso.';
comment on column permiso.accion is 'access = ve el módulo; read = consulta; write = crea, cambia o borra.';
comment on column permiso.descripcion is 'Texto que ve quien administra los accesos.';
comment on column opcion_menu.id is 'Identificador de la opción.';
comment on column opcion_menu.modulo is 'Módulo al que pertenece la opción.';
comment on column opcion_menu.etiqueta is 'Texto de la opción en el menú.';
comment on column opcion_menu.orden is 'Posición de la opción dentro de su módulo.';
comment on column opcion_menu.permiso is 'Permiso que se necesita para ver la opción.';
comment on column rol.codigo is 'Código del rol; coincide con el enum Rol del código para los roles de empresa.';
comment on column rol.descripcion is 'Qué puede hacer quien tiene el rol.';
comment on column rol_permiso.rol is 'Rol que recibe el permiso.';
comment on column rol_permiso.permiso is 'Permiso que da el rol.';
comment on column miembro_permiso.miembro_id is 'Fila de usuario_empresa_rol (persona + empresa) a la que aplica la excepción.';
comment on column miembro_permiso.permiso is 'Permiso agregado o quitado.';
comment on column miembro_permiso.efecto is 'CONCEDER agrega el permiso aunque el rol no lo dé; DENEGAR lo quita aunque el rol lo dé.';
