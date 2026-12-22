-- Catálogo de los estados de una saga de emisión (los que guarda el orquestador en instancia_saga.state), para el filtro y las
-- etiquetas de las pantallas del módulo operaciones. El codigo es el valor del enum EstadoSaga del orquestador; lo que se ajusta
-- desde la pantalla de catálogos es el nombre que ve la persona y si el estado se ofrece (activo).
create table estado_saga (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(40)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint estado_saga_pkey primary key (id),
    constraint uq_estado_saga_codigo unique (codigo)
);

insert into estado_saga (codigo, descripcion) values
    ('STOCK_PENDIENTE', 'Esperando el stock'),
    ('STOCK_RESERVADO', 'Stock reservado'),
    ('STOCK_NO_DISPONIBLE', 'Sin stock suficiente'),
    ('CREADO', 'Creado'),
    ('FIRMADO', 'Firmado'),
    ('FIRMA_FALLIDA', 'Firma fallida'),
    ('RECHAZADO_RECEPCION', 'Devuelto en recepción'),
    ('AUTORIZADO', 'Autorizado'),
    ('AUTORIZADO_SIN_NOTIFICACION', 'Autorizado sin correo'),
    ('NO_AUTORIZADO', 'No autorizado'),
    ('NOTIFICADO', 'Notificado'),
    ('NOTIFICACION_FALLIDA', 'Correo fallido'),
    ('EXPIRADA', 'Expirada');

comment on table estado_saga is 'Estados de una saga de emisión del orquestador (enum EstadoSaga), con el nombre que ve la persona.';
comment on column estado_saga.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column estado_saga.codigo is 'Código del estado tal como lo guarda el orquestador (CREADO, FIRMADO, NOTIFICACION_FALLIDA...).';
comment on column estado_saga.descripcion is 'Nombre para mostrar en pantallas y filtros.';
comment on column estado_saga.activo is 'false oculta el estado de los filtros sin borrarlo; las sagas que ya lo tienen lo conservan.';
comment on column estado_saga.actualizado_en is 'Última modificación de la fila.';
