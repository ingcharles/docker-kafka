-- Toda tabla genera su id en la base (UUID v7), también cuando la fila no la inserta el código.
alter table outbox_event alter column id set default generar_uuid_v7();
alter table saga_instance alter column id set default generar_uuid_v7();
alter table saga_step alter column id set default generar_uuid_v7();
