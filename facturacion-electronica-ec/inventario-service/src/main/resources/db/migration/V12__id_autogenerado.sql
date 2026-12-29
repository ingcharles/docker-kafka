-- Toda tabla genera su id en la base (UUID v7), también cuando la fila no la inserta el código.
alter table bodega alter column id set default generar_uuid_v7();
alter table categoria alter column id set default generar_uuid_v7();
alter table existencia_bodega alter column id set default generar_uuid_v7();
alter table imagen_item alter column id set default generar_uuid_v7();
alter table item alter column id set default generar_uuid_v7();
alter table movimiento_kardex alter column id set default generar_uuid_v7();
alter table outbox_event alter column id set default generar_uuid_v7();
alter table reserva_stock alter column id set default generar_uuid_v7();
