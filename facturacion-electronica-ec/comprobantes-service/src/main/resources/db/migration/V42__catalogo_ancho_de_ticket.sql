-- Anchos de papel para el ticket. La empresa elige uno (ajuste "empresa.ancho_ticket"); un papel nuevo es una fila, sin desplegar.
create table ancho_ticket (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(3)   not null,
    descripcion    varchar(100) not null,
    columnas       numeric(3)   not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint ancho_ticket_pkey primary key (id),
    constraint uq_ancho_ticket_codigo unique (codigo),
    constraint ck_ancho_ticket_columnas check (columnas > 0)
);

insert into ancho_ticket (codigo, descripcion, columnas) values
    ('80', 'Ticket 80 mm', 48),
    ('58', 'Ticket 58 mm', 32);

comment on table ancho_ticket is 'Anchos de papel de las impresoras de recibos que se pueden elegir para el ticket.';
comment on column ancho_ticket.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column ancho_ticket.codigo is 'Ancho del papel en milímetros; es lo que guarda el ajuste empresa.ancho_ticket.';
comment on column ancho_ticket.descripcion is 'Nombre para mostrar en pantallas.';
comment on column ancho_ticket.columnas is 'Caracteres por línea con la fuente normal de la impresora.';
comment on column ancho_ticket.activo is 'false oculta la opción y deja de aceptarse al pedir el ticket.';
comment on column ancho_ticket.actualizado_en is 'Última modificación de la fila.';
