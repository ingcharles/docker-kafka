-- Bodegas: dónde está físicamente la existencia de un ítem. Cada empresa (RUC) tiene una bodega principal, y la existencia,
-- el kárdex y las reservas pasan a llevarse por bodega. item.cantidad_disponible y item.cantidad_reservada siguen siendo
-- el total de todas las bodegas (se actualizan en la misma transacción que la existencia de la bodega).

create table bodega (
    id              uuid primary key,
    ruc             varchar(13) not null,
    codigo          varchar(20) not null,
    nombre          varchar(200) not null,
    direccion       varchar(300),
    es_principal    boolean not null default false,
    activa          boolean not null default true,
    creado_en       timestamptz not null,
    actualizado_en  timestamptz not null,
    constraint uq_bodega_ruc_codigo unique (ruc, codigo)
);

-- Como máximo una bodega principal por empresa.
create unique index uq_bodega_principal_por_ruc on bodega (ruc) where es_principal = true;

create table existencia_bodega (
    id                   uuid primary key,
    item_id              uuid not null references item (id),
    bodega_id            uuid not null references bodega (id),
    cantidad_disponible  numeric(14, 4) not null default 0 check (cantidad_disponible >= 0),
    cantidad_reservada   numeric(14, 4) not null default 0 check (cantidad_reservada >= 0),
    actualizado_en       timestamptz not null,
    constraint uq_existencia_bodega_item_bodega unique (item_id, bodega_id)
);

create index idx_existencia_bodega_bodega_id on existencia_bodega (bodega_id);

alter table movimiento_kardex add column bodega_id uuid references bodega (id);
alter table reserva_stock add column bodega_id uuid references bodega (id);

-- Lo que ya existe queda en la bodega principal de su empresa.
insert into bodega (id, ruc, codigo, nombre, es_principal, activa, creado_en, actualizado_en)
    select generar_uuid_v7(), r.ruc, '001', 'Bodega principal', true, true, now(), now()
    from (select distinct ruc from item) r;

insert into existencia_bodega (id, item_id, bodega_id, cantidad_disponible, cantidad_reservada, actualizado_en)
    select generar_uuid_v7(), i.id, b.id, i.cantidad_disponible, i.cantidad_reservada, now()
    from item i
    join bodega b on b.ruc = i.ruc and b.es_principal = true
    where i.tipo = 'PRODUCTO';

update movimiento_kardex m
    set bodega_id = b.id
    from item i
    join bodega b on b.ruc = i.ruc and b.es_principal = true
    where m.item_id = i.id;

update reserva_stock r
    set bodega_id = b.id
    from item i
    join bodega b on b.ruc = i.ruc and b.es_principal = true
    where r.item_id = i.id;

alter table movimiento_kardex alter column bodega_id set not null;
alter table reserva_stock alter column bodega_id set not null;

-- Un traspaso entre bodegas escribe una salida en el origen y una entrada en el destino.
alter table movimiento_kardex drop constraint chk_kardex_tipo_movimiento;
alter table movimiento_kardex add constraint chk_kardex_tipo_movimiento
    check (tipo_movimiento in ('ENTRADA', 'SALIDA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO', 'TRASPASO_ENTRADA', 'TRASPASO_SALIDA'));

create index idx_kardex_item_bodega on movimiento_kardex (item_id, bodega_id, creado_en);

comment on table bodega is 'Bodega o almacén de una empresa donde se guarda la existencia de los ítems.';
comment on column bodega.id is 'Identificador único de la bodega (UUID).';
comment on column bodega.ruc is 'RUC de la empresa dueña de la bodega.';
comment on column bodega.codigo is 'Código corto de la bodega, único por empresa.';
comment on column bodega.nombre is 'Nombre de la bodega.';
comment on column bodega.direccion is 'Dirección o ubicación de la bodega. Opcional.';
comment on column bodega.es_principal is 'Bodega que se usa cuando una operación no indica bodega. Una por empresa.';
comment on column bodega.activa is 'Una bodega inactiva no recibe nuevos movimientos.';
comment on column bodega.creado_en is 'Fecha y hora de creación.';
comment on column bodega.actualizado_en is 'Fecha y hora de la última modificación.';
comment on table existencia_bodega is 'Existencia de un ítem producto en una bodega.';
comment on column existencia_bodega.id is 'Identificador único de la existencia (UUID v7).';
comment on column existencia_bodega.item_id is 'Ítem.';
comment on column existencia_bodega.bodega_id is 'Bodega.';
comment on column existencia_bodega.cantidad_disponible is 'Cantidad que se puede vender o reservar en esta bodega.';
comment on column existencia_bodega.cantidad_reservada is 'Cantidad reservada por comprobantes aún no confirmados en esta bodega.';
comment on column existencia_bodega.actualizado_en is 'Fecha y hora de la última modificación.';
comment on column movimiento_kardex.bodega_id is 'Bodega a la que pertenece el movimiento; el saldo del kárdex se lleva por ítem y bodega.';
comment on column reserva_stock.bodega_id is 'Bodega de la que se reservó el stock.';
