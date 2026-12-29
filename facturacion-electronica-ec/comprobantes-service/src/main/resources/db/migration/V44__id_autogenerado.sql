-- Toda tabla genera su id en la base (UUID v7), también cuando la fila no la inserta el código.
alter table cliente alter column id set default generar_uuid_v7();
alter table comprobante alter column id set default generar_uuid_v7();
alter table comprobante_pago alter column id set default generar_uuid_v7();
alter table configuracion_empresa_local alter column id set default generar_uuid_v7();
alter table destinatario_guia_remision alter column id set default generar_uuid_v7();
alter table detalle_comprobante alter column id set default generar_uuid_v7();
alter table detalle_impuesto alter column id set default generar_uuid_v7();
alter table establecimiento_local alter column id set default generar_uuid_v7();
alter table idempotencia_emision alter column id set default generar_uuid_v7();
alter table item_local alter column id set default generar_uuid_v7();
alter table outbox_event alter column id set default generar_uuid_v7();
alter table punto_emision_local alter column id set default generar_uuid_v7();
alter table secuencial_comprobante alter column id set default generar_uuid_v7();
