-- Llave primaria de una columna (id UUID v7, ordenado por hora de creación) en las tablas que tenían llave compuesta:
-- limite_configuracion, rol_permiso y miembro_permiso. La clave natural de antes sigue siendo única (restricción uq_*).
-- opcion_menu ya tenía id; ahora también se genera ordenado cuando no se indica.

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

alter table limite_configuracion add column id uuid not null default generar_uuid_v7();
alter table limite_configuracion drop constraint limite_configuracion_pkey;
alter table limite_configuracion add primary key (id);
alter table limite_configuracion add constraint uq_limite_configuracion_ruc_operacion unique (ruc, operacion);
comment on column limite_configuracion.id is 'Identidad de la fila (UUID v7). La clave natural es (ruc, operacion), única.';

alter table rol_permiso add column id uuid not null default generar_uuid_v7();
alter table rol_permiso drop constraint rol_permiso_pkey;
alter table rol_permiso add primary key (id);
alter table rol_permiso add constraint uq_rol_permiso unique (rol, permiso);
comment on column rol_permiso.id is 'Identidad de la fila (UUID v7). La clave natural es (rol, permiso), única.';

alter table miembro_permiso add column id uuid not null default generar_uuid_v7();
alter table miembro_permiso drop constraint miembro_permiso_pkey;
alter table miembro_permiso add primary key (id);
alter table miembro_permiso add constraint uq_miembro_permiso unique (miembro_id, permiso);
comment on column miembro_permiso.id is 'Identidad de la fila (UUID v7). La clave natural es (miembro_id, permiso), única.';

alter table opcion_menu alter column id set default generar_uuid_v7();
