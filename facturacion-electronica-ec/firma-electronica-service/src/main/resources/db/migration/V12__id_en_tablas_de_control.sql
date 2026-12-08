-- Toda tabla lleva una llave primaria propia: columna id (UUID v7). La clave natural que era la llave primaria pasa a ser
-- única (uq_<tabla>_<columna>), así que las búsquedas, los ON CONFLICT y las claves foráneas por ella siguen igual.

alter table limite_uso add column id uuid not null default generar_uuid_v7();
alter table limite_uso drop constraint limite_uso_pkey cascade;
alter table limite_uso add constraint limite_uso_pkey primary key (id);
alter table limite_uso add constraint uq_limite_uso_clave unique (clave);
comment on column limite_uso.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es clave.';

alter table processed_message add column id uuid not null default generar_uuid_v7();
alter table processed_message drop constraint processed_message_pkey cascade;
alter table processed_message add constraint processed_message_pkey primary key (id);
alter table processed_message add constraint uq_processed_message_message_id unique (message_id);
comment on column processed_message.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es message_id.';

