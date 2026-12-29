-- Toda tabla genera su id en la base (UUID v7), también cuando la fila no la inserta el código.
alter table configuracion_empresa_local alter column id set default generar_uuid_v7();
alter table envio_sri alter column id set default generar_uuid_v7();
alter table outbox_event alter column id set default generar_uuid_v7();
