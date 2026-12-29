-- Mercadería que entra por un comprobante (devolución de una venta o compra), para controlar lo ya devuelto y poder deshacerlo.
create table ingreso_stock (
    id                    uuid          not null default generar_uuid_v7(),
    comprobante_id        uuid          not null,
    comprobante_origen_id uuid,
    item_id               uuid          not null references item (id),
    bodega_id             uuid          not null references bodega (id),
    cantidad              numeric(18,6) not null check (cantidad > 0),
    costo_unitario        numeric(18,6) not null check (costo_unitario >= 0),
    tipo                  varchar(20)   not null check (tipo in ('DEVOLUCION_VENTA', 'INGRESO_COMPRA')),
    estado                varchar(10)   not null check (estado in ('APLICADO', 'REVERSADO')),
    creado_en             timestamptz   not null default now(),
    constraint ingreso_stock_pkey primary key (id)
);

create index idx_ingreso_stock_comprobante on ingreso_stock (comprobante_id);
create index idx_ingreso_stock_origen on ingreso_stock (comprobante_origen_id);

comment on table ingreso_stock is 'Mercadería ingresada al inventario por un comprobante: devolución de una venta (nota de crédito o factura anulada) o compra (liquidación de compra).';
comment on column ingreso_stock.id is 'Identificador de la fila (UUID v7).';
comment on column ingreso_stock.comprobante_id is 'Comprobante que causó el ingreso.';
comment on column ingreso_stock.comprobante_origen_id is 'Factura de la que salió la mercadería devuelta; vacío en una compra.';
comment on column ingreso_stock.item_id is 'Producto ingresado.';
comment on column ingreso_stock.bodega_id is 'Bodega que lo recibió.';
comment on column ingreso_stock.cantidad is 'Unidades ingresadas.';
comment on column ingreso_stock.costo_unitario is 'Costo unitario en dólares con el que entró.';
comment on column ingreso_stock.tipo is 'DEVOLUCION_VENTA o INGRESO_COMPRA.';
comment on column ingreso_stock.estado is 'APLICADO, o REVERSADO si el comprobante que lo causó se anuló.';
comment on column ingreso_stock.creado_en is 'Cuándo se ingresó.';

alter table movimiento_kardex drop constraint chk_kardex_tipo_movimiento;
alter table movimiento_kardex add constraint chk_kardex_tipo_movimiento
    check (tipo_movimiento in ('ENTRADA', 'SALIDA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO', 'TRASPASO_ENTRADA', 'TRASPASO_SALIDA',
        'DEVOLUCION_VENTA', 'INGRESO_COMPRA', 'ANULACION_ENTRADA'));
comment on column movimiento_kardex.tipo_movimiento is 'ENTRADA, SALIDA, AJUSTE_POSITIVO, AJUSTE_NEGATIVO, TRASPASO_ENTRADA, TRASPASO_SALIDA, DEVOLUCION_VENTA, INGRESO_COMPRA o ANULACION_ENTRADA.';
