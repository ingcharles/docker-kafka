-- Catálogos de los nombres del historial de un comprobante que estaban escritos en el frontend, y leyenda del régimen RIMPE.
-- El codigo es el valor que guarda cada servicio; lo que se ajusta desde la pantalla de catálogos es el nombre que ve la persona.
create table estado_envio_sri (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(30)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint estado_envio_sri_pkey primary key (id),
    constraint uq_estado_envio_sri_codigo unique (codigo)
);

insert into estado_envio_sri (codigo, descripcion) values
    ('PENDIENTE_ENVIO', 'Pendiente de envío'),
    ('RECHAZADO_RECEPCION', 'Devuelto en recepción'),
    ('RECIBIDO', 'Recibido por el SRI'),
    ('AUTORIZADO', 'Autorizado'),
    ('NO_AUTORIZADO', 'No autorizado'),
    ('ERROR_CONSULTA', 'Sin respuesta del SRI');

comment on table estado_envio_sri is 'Estados del envío de un comprobante al SRI (enum EstadoEnvioSri del sri-conector), con el nombre que ve la persona.';
comment on column estado_envio_sri.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column estado_envio_sri.codigo is 'Código que guarda el servicio dueño del dato.';
comment on column estado_envio_sri.descripcion is 'Nombre para mostrar en pantallas.';
comment on column estado_envio_sri.activo is 'false oculta la fila de las pantallas, que entonces muestran el código.';
comment on column estado_envio_sri.actualizado_en is 'Última modificación de la fila.';

create table estado_correo (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(30)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint estado_correo_pkey primary key (id),
    constraint uq_estado_correo_codigo unique (codigo)
);

insert into estado_correo (codigo, descripcion) values
    ('ENVIADA', 'enviado'),
    ('FALLIDA', 'fallido');

comment on table estado_correo is 'Estados del correo de un comprobante (enum EstadoNotificacion de notificación), con el nombre que ve la persona.';
comment on column estado_correo.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column estado_correo.codigo is 'Código que guarda el servicio dueño del dato.';
comment on column estado_correo.descripcion is 'Nombre para mostrar en pantallas.';
comment on column estado_correo.activo is 'false oculta la fila de las pantallas, que entonces muestran el código.';
comment on column estado_correo.actualizado_en is 'Última modificación de la fila.';

create table paso_saga (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(40)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint paso_saga_pkey primary key (id),
    constraint uq_paso_saga_codigo unique (codigo)
);

insert into paso_saga (codigo, descripcion) values
    ('COMPROBANTE_CREADO', 'Comprobante creado'),
    ('COMPROBANTE_FIRMADO', 'Comprobante firmado'),
    ('FIRMA_FALLIDA', 'Falló la firma del comprobante'),
    ('COMPROBANTE_AUTORIZADO', 'Comprobante autorizado'),
    ('COMPROBANTE_ANULADO', 'Comprobante anulado'),
    ('SRI_RECIBIDO', 'El SRI recibió el comprobante'),
    ('SRI_RECHAZADO_RECEPCION', 'El SRI devolvió el comprobante en recepción'),
    ('SRI_AUTORIZADO', 'El SRI autorizó el comprobante'),
    ('SRI_NO_AUTORIZADO', 'El SRI no autorizó el comprobante'),
    ('NOTIFICACION_ENVIADA', 'Correo enviado al comprador'),
    ('NOTIFICACION_FALLIDA', 'Falló el envío del correo'),
    ('STOCK_RESERVADO', 'Stock reservado'),
    ('STOCK_NO_DISPONIBLE', 'No hay stock suficiente'),
    ('FIRMAR_COMPROBANTE', 'Se pidió firmar el comprobante'),
    ('ENVIAR_COMPROBANTE', 'Se pidió enviar el comprobante al SRI'),
    ('RESERVAR_STOCK', 'Se pidió reservar el stock'),
    ('STOCK_CONFIRMAR', 'Se pidió confirmar la salida del stock'),
    ('STOCK_LIBERAR', 'Se pidió liberar el stock reservado'),
    ('REENVIAR_NOTIFICACION', 'Se pidió reenviar el correo'),
    ('MARCAR_FIRMADO', 'Se registró el comprobante como firmado'),
    ('MARCAR_FIRMA_FALLIDA', 'Se registró la firma como fallida'),
    ('MARCAR_AUTORIZADO', 'Se registró el comprobante como autorizado'),
    ('MARCAR_NO_AUTORIZADO', 'Se registró el comprobante como no autorizado'),
    ('MARCAR_NOTIFICADO', 'Se registró el correo como enviado'),
    ('MARCAR_STOCK_INSUFICIENTE', 'Se registró el comprobante como sin stock suficiente'),
    ('ORQ-201', 'Reintento automático del proceso'),
    ('ORQ-203', 'Reenvío automático del correo'),
    ('ORQ-301', 'El correo no respondió a tiempo'),
    ('ORQ-401', 'El proceso quedó sin respuesta y requiere revisión manual'),
    ('ORQ-402', 'Falló un reintento automático');

comment on table paso_saga is 'Pasos que registra la saga del orquestador (eventos, comandos y notas de auditoría), con el nombre que ve la persona.';
comment on column paso_saga.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column paso_saga.codigo is 'Código que guarda el servicio dueño del dato.';
comment on column paso_saga.descripcion is 'Nombre para mostrar en pantallas.';
comment on column paso_saga.activo is 'false oculta la fila de las pantallas, que entonces muestran el código.';
comment on column paso_saga.actualizado_en is 'Última modificación de la fila.';

create table estado_paso_saga (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(20)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint estado_paso_saga_pkey primary key (id),
    constraint uq_estado_paso_saga_codigo unique (codigo)
);

insert into estado_paso_saga (codigo, descripcion) values
    ('RECIBIDO', 'recibido'),
    ('ENVIADO', 'enviado'),
    ('NOTA', 'nota');

comment on table estado_paso_saga is 'Estados de un paso de la saga (enum EstadoPasoSaga del orquestador), con el nombre que ve la persona.';
comment on column estado_paso_saga.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column estado_paso_saga.codigo is 'Código que guarda el servicio dueño del dato.';
comment on column estado_paso_saga.descripcion is 'Nombre para mostrar en pantallas.';
comment on column estado_paso_saga.activo is 'false oculta la fila de las pantallas, que entonces muestran el código.';
comment on column estado_paso_saga.actualizado_en is 'Última modificación de la fila.';

alter table regimen_rimpe add column leyenda varchar(100);
update regimen_rimpe set leyenda = 'CONTRIBUYENTE RÉGIMEN RIMPE' where codigo = 'RIMPE';
update regimen_rimpe set leyenda = 'CONTRIBUYENTE NEGOCIO POPULAR - RÉGIMEN RIMPE' where codigo = 'NEGOCIO_POPULAR';
alter table regimen_rimpe alter column leyenda set not null;
comment on column regimen_rimpe.leyenda is 'Anexo 22: texto literal que va en contribuyenteRimpe del XML, en el RIDE y en el ticket. El XSD del SRI puede restringirlo.';

alter table comprobante add column empresa_leyenda_rimpe varchar(100);
update comprobante c set empresa_leyenda_rimpe = r.leyenda from regimen_rimpe r where r.codigo = c.empresa_regimen_rimpe;
comment on column comprobante.empresa_leyenda_rimpe is 'Leyenda RIMPE vigente al emitir, copiada de regimen_rimpe: el RIDE de un comprobante ya emitido no cambia si se edita el catálogo. Vacío si no es RIMPE.';
comment on column comprobante.empresa_regimen_rimpe is 'Régimen RIMPE del emisor, RIMPE o NEGOCIO_POPULAR. Vacío si no es RIMPE.';
