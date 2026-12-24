-- Roles que no pertenecen a ninguna empresa (hoy solo SUPER_ADMIN; mañana, por ejemplo, soporte o auditor). Reemplaza a
-- usuario_super_admin (V33): el rol dice qué puede hacer y usuario_rol_plataforma quién lo tiene. Se otorgan con
-- scripts/rol-plataforma.sh; no hay endpoint para darse uno.
alter table rol add column de_plataforma boolean not null default false;
comment on column rol.de_plataforma is 'true = rol de la plataforma, sin empresa (usuario_rol_plataforma).';

update rol set de_plataforma = true,
    descripcion = 'Administra la plataforma: catálogos del SRI, permisos de los roles y menú. Se da a una cuenta (usuario_rol_plataforma); no se asigna a una empresa'
    where codigo = 'SUPER_ADMIN';

alter table rol add constraint uq_rol_codigo_de_plataforma unique (codigo, de_plataforma);

create table usuario_rol_plataforma (
    id            uuid primary key default gen_random_uuid(),
    usuario_id    uuid        not null references usuario (id) on delete cascade,
    rol           varchar(20) not null,
    de_plataforma boolean     not null default true,
    otorgado_en   timestamptz not null default now(),
    constraint uq_usuario_rol_plataforma unique (usuario_id, rol),
    constraint ck_usuario_rol_plataforma_rol check (de_plataforma),
    constraint fk_usuario_rol_plataforma_rol foreign key (rol, de_plataforma) references rol (codigo, de_plataforma)
);

comment on table usuario_rol_plataforma is 'Qué cuentas tienen un rol de plataforma. La base solo admite roles con rol.de_plataforma = true.';
comment on column usuario_rol_plataforma.de_plataforma is 'Siempre true: con la llave foránea impide asignar aquí un rol de empresa.';
comment on column usuario_rol_plataforma.otorgado_en is 'Cuándo se le dio el rol.';

insert into usuario_rol_plataforma (usuario_id, rol, otorgado_en)
    select usuario_id, 'SUPER_ADMIN', otorgado_en from usuario_super_admin;

drop table usuario_super_admin;
