-- "Olvidé mi contraseña": token de un solo uso que llega por correo. Solo se guarda su hash (SHA-256): quien lea la base
-- no puede usar los tokens pendientes.
create table recuperacion_password (
    id          uuid primary key,
    usuario_id  uuid         not null references usuario (id),
    token_hash  varchar(64)  not null unique,
    creado_en   timestamptz  not null,
    expira_en   timestamptz  not null,
    usado_en    timestamptz
);
create index idx_recuperacion_password_usuario on recuperacion_password (usuario_id);

comment on table recuperacion_password is 'Solicitudes de recuperación de contraseña. Cada una vale un solo uso y vence a los pocos minutos.';
comment on column recuperacion_password.id is 'Identificador de la solicitud.';
comment on column recuperacion_password.usuario_id is 'Usuario que pidió recuperar su contraseña.';
comment on column recuperacion_password.token_hash is 'SHA-256 en hexadecimal del token enviado por correo; el token en claro no se guarda.';
comment on column recuperacion_password.creado_en is 'Cuándo se pidió (UTC).';
comment on column recuperacion_password.expira_en is 'Hasta cuándo sirve el token (UTC).';
comment on column recuperacion_password.usado_en is 'Cuándo se usó para cambiar la contraseña, o cuándo se invalidó al pedir otro (UTC); null = sigue vigente.';

-- Límite de solicitudes por cuenta: 3 cada hora (el contador usa la huella del correo, igual que el login).
insert into limite_configuracion (ruc, operacion, maximo_usuario, maximo_empresa, ventana_segundos)
values ('*', 'recuperacion-password', 3, 0, 3600);
