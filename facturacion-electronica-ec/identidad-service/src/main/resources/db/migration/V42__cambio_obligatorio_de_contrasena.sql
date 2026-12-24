-- Una cuenta creada por un ADMIN nace con el correo como contraseña: hasta que la cambie no puede operar.
alter table usuario add column debe_cambiar_contrasena boolean not null default false;

comment on column usuario.debe_cambiar_contrasena is 'Obliga a cambiar la contraseña en el siguiente ingreso';
