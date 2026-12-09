-- Catálogo de tipos de comprobante electrónico (Tabla 3 del SRI). Hasta ahora vivía solo como enum en el código y como texto
-- suelto en comprobante, secuencial_comprobante y la plantilla de correo; ahora los combos y listados lo leen de la base.
create table tipo_comprobante (
    id             uuid         not null default generar_uuid_v7(),
    codigo         varchar(2)   not null,
    clave          varchar(30)  not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint tipo_comprobante_pkey primary key (id),
    constraint uq_tipo_comprobante_codigo unique (codigo),
    constraint uq_tipo_comprobante_clave unique (clave)
);

insert into tipo_comprobante (codigo, clave, descripcion) values
    ('01', 'FACTURA', 'Factura'),
    ('03', 'LIQUIDACION_COMPRA', 'Liquidación de compra'),
    ('04', 'NOTA_CREDITO', 'Nota de crédito'),
    ('05', 'NOTA_DEBITO', 'Nota de débito'),
    ('06', 'GUIA_REMISION', 'Guía de remisión'),
    ('07', 'RETENCION', 'Comprobante de retención');

comment on table tipo_comprobante is 'Catálogo de tipos de comprobante electrónico (Tabla 3 del SRI).';
comment on column tipo_comprobante.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';
comment on column tipo_comprobante.codigo is 'Código SRI del documento, el que va en la clave de acceso (01 factura, 03 liquidación de compra, 04 nota de crédito, 05 nota de débito, 06 guía de remisión, 07 retención).';
comment on column tipo_comprobante.clave is 'Nombre con el que el sistema identifica el tipo en las API y en las columnas tipo_comprobante (FACTURA, NOTA_CREDITO...). Coincide con el enum TipoComprobante.';
comment on column tipo_comprobante.descripcion is 'Nombre para mostrar en pantallas y combos (Factura, Nota de crédito...).';
comment on column tipo_comprobante.activo is 'false oculta el tipo de los combos sin borrarlo; los comprobantes ya emitidos conservan su tipo.';
comment on column tipo_comprobante.actualizado_en is 'Última modificación de la fila.';
