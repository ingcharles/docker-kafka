-- Toda tabla genera su id en la base (UUID v7), también cuando la fila no la inserta el código.
alter table api_key alter column id set default generar_uuid_v7();
alter table empresa_local alter column id set default generar_uuid_v7();
alter table establecimiento_local alter column id set default generar_uuid_v7();
alter table punto_emision_local alter column id set default generar_uuid_v7();
alter table recuperacion_password alter column id set default generar_uuid_v7();
alter table usuario alter column id set default generar_uuid_v7();
alter table usuario_empresa_rol alter column id set default generar_uuid_v7();
alter table usuario_rol_plataforma alter column id set default generar_uuid_v7();
