-- Catálogos de los combos de la empresa que estaban escritos en el frontend: ambiente del SRI y régimen RIMPE. El codigo es el valor
-- que entiende el servicio (los enums Ambiente y RegimenRimpe lo validan y de ahí salen los códigos del XML y la leyenda legal del
-- RIDE); lo que se ajusta desde la pantalla de catálogos es el nombre que ve la persona y si la opción se ofrece (activo).
create table ambiente (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(20)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint ambiente_pkey primary key (id),
    constraint uq_ambiente_codigo unique (codigo)
);

insert into ambiente (codigo, descripcion) values
    ('PRUEBAS', 'Pruebas'),
    ('PRODUCCION', 'Producción');

comment on table ambiente is 'Ambientes del SRI en los que una empresa emite (Tabla 4 de la ficha técnica: 1 pruebas, 2 producción).';
comment on column ambiente.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column ambiente.codigo is 'Código del ambiente que guarda la empresa y valida el servicio (PRUEBAS, PRODUCCION).';
comment on column ambiente.descripcion is 'Nombre para mostrar en pantallas y combos.';
comment on column ambiente.activo is 'false oculta la opción de los combos sin borrarla; las empresas que ya la usan la conservan.';
comment on column ambiente.actualizado_en is 'Última modificación de la fila.';

create table regimen_rimpe (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(30)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint regimen_rimpe_pkey primary key (id),
    constraint uq_regimen_rimpe_codigo unique (codigo)
);

insert into regimen_rimpe (codigo, descripcion) values
    ('RIMPE', 'RIMPE emprendedor'),
    ('NEGOCIO_POPULAR', 'RIMPE negocio popular');

comment on table regimen_rimpe is 'Regímenes RIMPE de la empresa (Anexo 22 de la ficha técnica); sin régimen = la empresa no es RIMPE.';
comment on column regimen_rimpe.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column regimen_rimpe.codigo is 'Código del régimen que guarda la empresa y valida el servicio (RIMPE, NEGOCIO_POPULAR); la leyenda legal del XML y del RIDE sale del enum RegimenRimpe.';
comment on column regimen_rimpe.descripcion is 'Nombre para mostrar en pantallas y combos.';
comment on column regimen_rimpe.activo is 'false oculta la opción de los combos sin borrarla; las empresas que ya la usan la conservan.';
comment on column regimen_rimpe.actualizado_en is 'Última modificación de la fila.';
