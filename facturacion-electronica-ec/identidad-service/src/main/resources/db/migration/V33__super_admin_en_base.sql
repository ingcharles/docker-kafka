-- Quién es super administrador de la plataforma deja de ser una variable de ambiente (SUPER_ADMIN_EMAILS) y pasa a la base:
-- una fila por usuario. No hay endpoint para darse ese permiso a uno mismo; el primero se otorga con scripts/super-admin.sh
-- (también para los demás).
create table usuario_super_admin (
    usuario_id    uuid primary key references usuario (id) on delete cascade,
    otorgado_en   timestamptz not null default now()
);

comment on table usuario_super_admin is 'Usuarios que administran la plataforma (catálogos del SRI, permisos de los roles y menú). Una fila = es super administrador.';
comment on column usuario_super_admin.usuario_id is 'Cuenta que tiene el permiso; si la cuenta se borra, el permiso se va con ella.';
comment on column usuario_super_admin.otorgado_en is 'Cuándo se le dio el permiso.';

update rol set descripcion = 'Administra la plataforma: catálogos del SRI, permisos de los roles y menú. Se da a una cuenta (tabla usuario_super_admin); no se asigna a una empresa'
    where codigo = 'SUPER_ADMIN';
