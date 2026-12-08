-- Toda tabla lleva una llave primaria propia: columna id (UUID v7). La clave natural que era la llave primaria pasa a ser
-- única (uq_<tabla>_<columna>), así que las búsquedas, los ON CONFLICT y las claves foráneas por ella siguen igual.

alter table modulo add column id uuid not null default generar_uuid_v7();
alter table modulo drop constraint modulo_pkey cascade;
alter table modulo add constraint modulo_pkey primary key (id);
alter table modulo add constraint uq_modulo_codigo unique (codigo);
comment on column modulo.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';

alter table permiso add column id uuid not null default generar_uuid_v7();
alter table permiso drop constraint permiso_pkey cascade;
alter table permiso add constraint permiso_pkey primary key (id);
alter table permiso add constraint uq_permiso_codigo unique (codigo);
comment on column permiso.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';

alter table rol add column id uuid not null default generar_uuid_v7();
alter table rol drop constraint rol_pkey cascade;
alter table rol add constraint rol_pkey primary key (id);
alter table rol add constraint uq_rol_codigo unique (codigo);
comment on column rol.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';

alter table limite_uso add column id uuid not null default generar_uuid_v7();
alter table limite_uso drop constraint limite_uso_pkey cascade;
alter table limite_uso add constraint limite_uso_pkey primary key (id);
alter table limite_uso add constraint uq_limite_uso_clave unique (clave);
comment on column limite_uso.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es clave.';

-- Las claves foráneas se soltaron junto con la llave primaria anterior; se vuelven a crear sobre la clave única.
alter table permiso add constraint permiso_modulo_fkey foreign key (modulo) references modulo (codigo);
alter table opcion_menu add constraint opcion_menu_modulo_fkey foreign key (modulo) references modulo (codigo);
alter table opcion_menu add constraint opcion_menu_permiso_fkey foreign key (permiso) references permiso (codigo);
alter table rol_permiso add constraint rol_permiso_permiso_fkey foreign key (permiso) references permiso (codigo);
alter table rol_permiso add constraint rol_permiso_rol_fkey foreign key (rol) references rol (codigo);
alter table usuario_empresa_rol add constraint fk_usuario_empresa_rol_rol foreign key (rol) references rol (codigo);
alter table api_key add constraint fk_api_key_rol foreign key (rol) references rol (codigo);
alter table usuario_empresa_rol_permiso add constraint fk_usuario_empresa_rol_permiso_permiso foreign key (permiso) references permiso (codigo);
