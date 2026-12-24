-- Colores principales que una empresa puede elegir para la interfaz (ajuste "empresa.color_clase"). El codigo es el nombre
-- de la clase CSS (color-<codigo en minúsculas>) que define los tonos; un color nuevo necesita su fila y su clase.
create table color_interfaz (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(30)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint color_interfaz_pkey primary key (id),
    constraint uq_color_interfaz_codigo unique (codigo)
);

insert into color_interfaz (codigo, descripcion) values
    ('INDIGO', 'Índigo'),
    ('AZUL', 'Azul'),
    ('TURQUESA', 'Turquesa'),
    ('VERDE', 'Verde'),
    ('MORADO', 'Morado'),
    ('ROSA', 'Rosa'),
    ('ROJO', 'Rojo'),
    ('NARANJA', 'Naranja'),
    ('GRAFITO', 'Grafito');

comment on table color_interfaz is 'Colores principales de la interfaz que una empresa puede elegir.';
comment on column color_interfaz.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column color_interfaz.codigo is 'Nombre de la clase CSS del color; es lo que guarda el ajuste empresa.color_clase.';
comment on column color_interfaz.descripcion is 'Nombre para mostrar en pantallas.';
comment on column color_interfaz.activo is 'false oculta la opción de los combos sin borrarla; las empresas que ya la usan la conservan.';
comment on column color_interfaz.actualizado_en is 'Última modificación de la fila.';

-- La pantalla guardaba el color del RIDE como "ride.color", que nadie leía: la clave es "empresa.color1".
update configuracion_empresa_local set clave = 'empresa.color1' where clave = 'ride.color';
