-- B6: libreta de clientes (compradores) de cada empresa, para no escribir el comprador a mano en cada factura.
-- B7: registro de la anulación de un comprobante autorizado (la anulación formal se hace en el portal del SRI;
--     aquí solo queda constancia con fecha y motivo).
-- Corre contra el esquema "comprobantes".

create table cliente (
    id                  uuid primary key,
    empresa_ruc         varchar(13)  not null,
    tipo_identificacion varchar(2)   not null,
    identificacion      varchar(20)  not null,
    razon_social        varchar(300) not null,
    correo              varchar(300),
    direccion           varchar(300),
    telefono            varchar(30),
    activo              boolean      not null default true,
    creado_en           timestamptz  not null,
    actualizado_en      timestamptz  not null,
    constraint uq_cliente_empresa_identificacion unique (empresa_ruc, identificacion)
);
create index idx_cliente_empresa_razon_social on cliente (empresa_ruc, lower(razon_social));

comment on table cliente is 'Libreta de clientes (compradores) de una empresa; sirve para autocompletar el comprador al emitir. Una fila por empresa e identificación.';
comment on column cliente.id is 'Identificador del cliente.';
comment on column cliente.empresa_ruc is 'RUC de la empresa dueña de la libreta (el de la api-key que lo creó).';
comment on column cliente.tipo_identificacion is 'Código de la Tabla 6 del SRI: 04 RUC, 05 cédula, 06 pasaporte, 07 consumidor final, 08 identificación del exterior.';
comment on column cliente.identificacion is 'Número de identificación; único por empresa.';
comment on column cliente.razon_social is 'Nombres y apellidos o razón social del cliente.';
comment on column cliente.correo is 'Correo al que se envía el comprobante; opcional.';
comment on column cliente.direccion is 'Dirección del cliente; opcional.';
comment on column cliente.telefono is 'Teléfono del cliente; opcional.';
comment on column cliente.activo is 'false = dado de baja (no se borra: queda el historial); no aparece en el autocompletado.';
comment on column cliente.creado_en is 'Cuándo se registró (UTC).';
comment on column cliente.actualizado_en is 'Última modificación de sus datos o de su estado (UTC).';

alter table comprobante add column anulado_en timestamptz;
alter table comprobante add column motivo_anulacion varchar(300);

comment on column comprobante.anulado_en is 'Fecha en que el comprobante se anuló en el SRI (la que informa el usuario, UTC); null si no está anulado.';
comment on column comprobante.motivo_anulacion is 'Motivo de la anulación que registró el usuario; null si no está anulado.';
