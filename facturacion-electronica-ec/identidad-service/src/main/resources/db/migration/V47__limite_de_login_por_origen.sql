-- Intentos de inicio de sesión por dirección IP (ver LimiteDeLogin). Con 0 en maximo_usuario queda sin límite.
insert into limite_configuracion (ruc, operacion, maximo_usuario, maximo_empresa, ventana_segundos) values
    ('*', 'login-origen', 300, 0, 900);

comment on column limite_configuracion.operacion is 'Operación limitada: login, login-origen, creacion-api-key, emision, carga-certificado o reenvio-correo.';
