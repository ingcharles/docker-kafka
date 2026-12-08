-- Toda tabla lleva una llave primaria propia: columna id (UUID v7). La clave natural que era la llave primaria pasa a ser
-- única (uq_<tabla>_<columna>), así que las búsquedas, los ON CONFLICT y las claves foráneas por ella siguen igual.

create or replace function generar_uuid_v7() returns uuid
    language sql volatile parallel safe
as $$
    select encode(
        set_bit(set_bit(
            overlay(uuid_send(gen_random_uuid())
                placing substring(int8send(floor(extract(epoch from clock_timestamp()) * 1000)::bigint) from 3)
                from 1 for 6),
            52, 1), 53, 1),
        'hex')::uuid
$$;

comment on function generar_uuid_v7() is 'UUID versión 7 (RFC 9562): 48 bits de milisegundos y el resto aleatorio. Los ids nuevos quedan al final del índice de la llave primaria. La aplicación usa el equivalente UuidV7.generar() de facturacion-commons.';

alter table processed_message add column id uuid not null default generar_uuid_v7();
alter table processed_message drop constraint processed_message_pkey cascade;
alter table processed_message add constraint processed_message_pkey primary key (id);
alter table processed_message add constraint uq_processed_message_message_id unique (message_id);
comment on column processed_message.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es message_id.';

