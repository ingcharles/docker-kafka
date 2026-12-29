-- Toda tabla genera su id en la base (UUID v7), también cuando la fila no la inserta el código.
alter table certificado_digital alter column id set default generar_uuid_v7();
alter table configuracion_empresa alter column id set default generar_uuid_v7();
alter table empresa alter column id set default generar_uuid_v7();
alter table establecimiento alter column id set default generar_uuid_v7();
alter table outbox_event alter column id set default generar_uuid_v7();
alter table punto_emision alter column id set default generar_uuid_v7();
