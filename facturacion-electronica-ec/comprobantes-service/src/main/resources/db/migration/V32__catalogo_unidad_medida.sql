-- Catálogo de unidades de medida de los ítems. El campo item.unidad_medida (inventario) era texto libre y cada quien escribía lo suyo
-- (UN, UNIDAD, unid.); ahora los combos lo leen de la base y el ítem guarda el código elegido. No es una tabla del SRI: el XML acepta
-- cualquier texto, así que la lista se ajusta desde la pantalla de catálogos sin redesplegar.
create table unidad_medida (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(30)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint unidad_medida_pkey primary key (id),
    constraint uq_unidad_medida_codigo unique (codigo)
);

insert into unidad_medida (codigo, descripcion) values
    ('UNIDAD', 'Unidad'),
    ('DOCENA', 'Docena'),
    ('PAQUETE', 'Paquete'),
    ('CAJA', 'Caja'),
    ('GRAMO', 'Gramo'),
    ('KILOGRAMO', 'Kilogramo'),
    ('LIBRA', 'Libra'),
    ('MILILITRO', 'Mililitro'),
    ('LITRO', 'Litro'),
    ('GALON', 'Galón'),
    ('CENTIMETRO', 'Centímetro'),
    ('METRO', 'Metro'),
    ('METRO_CUADRADO', 'Metro cuadrado'),
    ('METRO_CUBICO', 'Metro cúbico'),
    ('HORA', 'Hora'),
    ('DIA', 'Día'),
    ('MES', 'Mes'),
    ('SERVICIO', 'Servicio');

comment on table unidad_medida is 'Catálogo de unidades de medida de los ítems (inventario guarda el código elegido en item.unidad_medida).';
comment on column unidad_medida.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column unidad_medida.codigo is 'Código de la unidad: es el valor que se guarda en el ítem y el que viaja en el XML (UNIDAD, KILOGRAMO, HORA...).';
comment on column unidad_medida.descripcion is 'Nombre para mostrar en pantallas y combos (Unidad, Kilogramo, Hora...).';
comment on column unidad_medida.activo is 'false oculta la unidad de los combos sin borrarla; los ítems que ya la usan la conservan.';
comment on column unidad_medida.actualizado_en is 'Última modificación de la fila.';
