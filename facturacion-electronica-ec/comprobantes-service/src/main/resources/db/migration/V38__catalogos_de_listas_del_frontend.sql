-- Catálogos de las listas que estaban escritas en el frontend. El codigo es el valor que entiende cada servicio (sus enums lo
-- validan); lo que se ajusta desde la pantalla de catálogos es el nombre que ve la persona y si la opción se ofrece (activo).
create table estado_comprobante (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(30)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint estado_comprobante_pkey primary key (id),
    constraint uq_estado_comprobante_codigo unique (codigo)
);

insert into estado_comprobante (codigo, descripcion) values
    ('BORRADOR', 'En proceso'),
    ('FIRMADO', 'Firmado, enviando al SRI'),
    ('FIRMA_FALLIDA', 'Falló la firma'),
    ('AUTORIZADO', 'Autorizado'),
    ('NO_AUTORIZADO', 'No autorizado'),
    ('NOTIFICADO', 'Autorizado y enviado por correo'),
    ('ANULADO', 'Anulado'),
    ('STOCK_INSUFICIENTE', 'Sin stock suficiente');

comment on table estado_comprobante is 'Estados de un comprobante (enum EstadoComprobante), con el nombre que ve la persona.';
comment on column estado_comprobante.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column estado_comprobante.codigo is 'Código que guarda y valida el servicio dueño del dato.';
comment on column estado_comprobante.descripcion is 'Nombre para mostrar en pantallas y filtros.';
comment on column estado_comprobante.activo is 'false oculta la opción de los combos sin borrarla; los registros que ya la usan la conservan.';
comment on column estado_comprobante.actualizado_en is 'Última modificación de la fila.';

create table tipo_establecimiento (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(20)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint tipo_establecimiento_pkey primary key (id),
    constraint uq_tipo_establecimiento_codigo unique (codigo)
);

insert into tipo_establecimiento (codigo, descripcion) values
    ('MATRIZ', 'Matriz'),
    ('SUCURSAL', 'Sucursal');

comment on table tipo_establecimiento is 'Tipos de establecimiento de una empresa.';
comment on column tipo_establecimiento.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column tipo_establecimiento.codigo is 'Código que guarda y valida el servicio dueño del dato.';
comment on column tipo_establecimiento.descripcion is 'Nombre para mostrar en pantallas y filtros.';
comment on column tipo_establecimiento.activo is 'false oculta la opción de los combos sin borrarla; los registros que ya la usan la conservan.';
comment on column tipo_establecimiento.actualizado_en is 'Última modificación de la fila.';

create table tipo_item (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(20)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint tipo_item_pkey primary key (id),
    constraint uq_tipo_item_codigo unique (codigo)
);

insert into tipo_item (codigo, descripcion) values
    ('PRODUCTO', 'Producto'),
    ('SERVICIO', 'Servicio');

comment on table tipo_item is 'Tipos de ítem del inventario (enum TipoItem de inventario-service).';
comment on column tipo_item.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column tipo_item.codigo is 'Código que guarda y valida el servicio dueño del dato.';
comment on column tipo_item.descripcion is 'Nombre para mostrar en pantallas y filtros.';
comment on column tipo_item.activo is 'false oculta la opción de los combos sin borrarla; los registros que ya la usan la conservan.';
comment on column tipo_item.actualizado_en is 'Última modificación de la fila.';

create table tipo_movimiento (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(30)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint tipo_movimiento_pkey primary key (id),
    constraint uq_tipo_movimiento_codigo unique (codigo)
);

insert into tipo_movimiento (codigo, descripcion) values
    ('ENTRADA', 'Entrada'),
    ('SALIDA', 'Salida'),
    ('AJUSTE_POSITIVO', 'Ajuste (suma)'),
    ('AJUSTE_NEGATIVO', 'Ajuste (resta)'),
    ('TRASPASO_SALIDA', 'Traspaso (sale)'),
    ('TRASPASO_ENTRADA', 'Traspaso (entra)');

comment on table tipo_movimiento is 'Tipos de movimiento del kárdex (enum TipoMovimientoKardex de inventario-service).';
comment on column tipo_movimiento.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column tipo_movimiento.codigo is 'Código que guarda y valida el servicio dueño del dato.';
comment on column tipo_movimiento.descripcion is 'Nombre para mostrar en pantallas y filtros.';
comment on column tipo_movimiento.activo is 'false oculta la opción de los combos sin borrarla; los registros que ya la usan la conservan.';
comment on column tipo_movimiento.actualizado_en is 'Última modificación de la fila.';

create table efecto_permiso (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(20)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint efecto_permiso_pkey primary key (id),
    constraint uq_efecto_permiso_codigo unique (codigo)
);

insert into efecto_permiso (codigo, descripcion) values
    ('CONCEDER', 'Agrega el permiso'),
    ('DENEGAR', 'Quita el permiso');

comment on table efecto_permiso is 'Efectos de una excepción de permiso por persona (enum EfectoPermiso de identidad-service).';
comment on column efecto_permiso.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column efecto_permiso.codigo is 'Código que guarda y valida el servicio dueño del dato.';
comment on column efecto_permiso.descripcion is 'Nombre para mostrar en pantallas y filtros.';
comment on column efecto_permiso.activo is 'false oculta la opción de los combos sin borrarla; los registros que ya la usan la conservan.';
comment on column efecto_permiso.actualizado_en is 'Última modificación de la fila.';

create table agrupacion_reporte (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(10)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint agrupacion_reporte_pkey primary key (id),
    constraint uq_agrupacion_reporte_codigo unique (codigo)
);

insert into agrupacion_reporte (codigo, descripcion) values
    ('DIA', 'Por día'),
    ('MES', 'Por mes');

comment on table agrupacion_reporte is 'Cómo se agrupan los reportes por periodo (enum AgrupacionReporte).';
comment on column agrupacion_reporte.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column agrupacion_reporte.codigo is 'Código que guarda y valida el servicio dueño del dato.';
comment on column agrupacion_reporte.descripcion is 'Nombre para mostrar en pantallas y filtros.';
comment on column agrupacion_reporte.activo is 'false oculta la opción de los combos sin borrarla; los registros que ya la usan la conservan.';
comment on column agrupacion_reporte.actualizado_en is 'Última modificación de la fila.';
