-- Toda tabla lleva una llave primaria propia: columna id (UUID v7). La clave natural que era la llave primaria pasa a ser
-- única (uq_<tabla>_<columna>), así que las búsquedas, los ON CONFLICT y las claves foráneas por ella siguen igual.

alter table forma_pago add column id uuid not null default generar_uuid_v7();
alter table forma_pago drop constraint forma_pago_pkey cascade;
alter table forma_pago add constraint forma_pago_pkey primary key (id);
alter table forma_pago add constraint uq_forma_pago_codigo unique (codigo);
comment on column forma_pago.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';

alter table impuesto add column id uuid not null default generar_uuid_v7();
alter table impuesto drop constraint impuesto_pkey cascade;
alter table impuesto add constraint impuesto_pkey primary key (id);
alter table impuesto add constraint uq_impuesto_codigo unique (codigo);
comment on column impuesto.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';

alter table impuesto_retencion add column id uuid not null default generar_uuid_v7();
alter table impuesto_retencion drop constraint impuesto_retencion_pkey cascade;
alter table impuesto_retencion add constraint impuesto_retencion_pkey primary key (id);
alter table impuesto_retencion add constraint uq_impuesto_retencion_codigo unique (codigo);
comment on column impuesto_retencion.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';

alter table sustento_tributario add column id uuid not null default generar_uuid_v7();
alter table sustento_tributario drop constraint sustento_tributario_pkey cascade;
alter table sustento_tributario add constraint sustento_tributario_pkey primary key (id);
alter table sustento_tributario add constraint uq_sustento_tributario_codigo unique (codigo);
comment on column sustento_tributario.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';

alter table tipo_identificacion add column id uuid not null default generar_uuid_v7();
alter table tipo_identificacion drop constraint tipo_identificacion_pkey cascade;
alter table tipo_identificacion add constraint tipo_identificacion_pkey primary key (id);
alter table tipo_identificacion add constraint uq_tipo_identificacion_codigo unique (codigo);
comment on column tipo_identificacion.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es codigo.';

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

-- Las claves foráneas se soltaron junto con la llave primaria anterior; se vuelven a crear sobre la clave única.
alter table comprobante_pago add constraint fk_comprobante_pago_forma_pago foreign key (forma_pago) references forma_pago (codigo) not valid;
alter table tarifa_impuesto add constraint fk_tarifa_impuesto_impuesto foreign key (impuesto_codigo) references impuesto (codigo);
alter table retencion add constraint fk_retencion_impuesto_retencion foreign key (impuesto_codigo) references impuesto_retencion (codigo);
