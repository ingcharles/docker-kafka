-- Segundo factor de acceso (código de un solo uso). Se activa por ambiente (SEGUNDO_FACTOR_HABILITADO); aquí queda qué
-- roles lo exigen y el secreto de cada cuenta.
alter table rol add column exige_segundo_factor boolean not null default false;
update rol set exige_segundo_factor = true where codigo in ('SUPER_ADMIN', 'ADMIN');

comment on column rol.exige_segundo_factor is 'true: quien tenga este rol (en una empresa o de plataforma) debe usar segundo factor cuando está habilitado en el ambiente.';

create table usuario_segundo_factor (
    id                uuid primary key default generar_uuid_v7(),
    usuario_id        uuid not null unique references usuario (id) on delete cascade,
    secreto_cifrado   bytea,
    activo            boolean not null default false,
    ultimo_paso       bigint,
    desafio_huella    varchar(64) unique,
    desafio_vence_en  timestamptz,
    creado_en         timestamptz not null,
    actualizado_en    timestamptz not null
);

comment on table usuario_segundo_factor is 'Segundo factor de una cuenta: secreto de su aplicación de autenticación y desafío del inicio de sesión en curso.';
comment on column usuario_segundo_factor.id is 'Identificador (UUID v7).';
comment on column usuario_segundo_factor.usuario_id is 'Cuenta; una fila como máximo por cuenta.';
comment on column usuario_segundo_factor.secreto_cifrado is 'Secreto TOTP cifrado con AES-256-GCM (IDENTIDAD_CIFRADO_CLAVE); null hasta que se configura.';
comment on column usuario_segundo_factor.activo is 'true: la cuenta ya confirmó su aplicación con un código y se le pide siempre.';
comment on column usuario_segundo_factor.ultimo_paso is 'Último intervalo de 30 s cuyo código se aceptó; uno igual o anterior se rechaza.';
comment on column usuario_segundo_factor.desafio_huella is 'SHA-256 del desafío pendiente; null sin un inicio de sesión a medias.';
comment on column usuario_segundo_factor.desafio_vence_en is 'Hasta cuándo sirve el desafío pendiente.';
comment on column usuario_segundo_factor.creado_en is 'Cuándo se creó la fila.';
comment on column usuario_segundo_factor.actualizado_en is 'Último cambio.';

create table usuario_codigo_recuperacion (
    id         uuid primary key default generar_uuid_v7(),
    usuario_id uuid not null references usuario (id) on delete cascade,
    huella     varchar(64) not null,
    creado_en  timestamptz not null,
    usado_en   timestamptz,
    unique (usuario_id, huella)
);

comment on table usuario_codigo_recuperacion is 'Códigos de un solo uso para entrar sin la aplicación de autenticación.';
comment on column usuario_codigo_recuperacion.id is 'Identificador (UUID v7).';
comment on column usuario_codigo_recuperacion.usuario_id is 'Cuenta dueña del código.';
comment on column usuario_codigo_recuperacion.huella is 'SHA-256 del código (en claro solo se muestra una vez, al configurarlo).';
comment on column usuario_codigo_recuperacion.creado_en is 'Cuándo se generó.';
comment on column usuario_codigo_recuperacion.usado_en is 'Cuándo se usó; null si sigue disponible.';

-- Códigos sin éxito de una misma cuenta (ver SegundoFactorService). Con 0 en maximo_usuario queda sin límite.
insert into limite_configuracion (ruc, operacion, maximo_usuario, maximo_empresa, ventana_segundos) values
    ('*', 'login-segundo-factor', 5, 0, 900);

comment on column limite_configuracion.operacion is 'Operación limitada: login, login-origen, login-segundo-factor, creacion-api-key, emision, carga-certificado o reenvio-correo.';
