-- Vocabulario: quien tiene una cuenta es un "usuario" (tabla usuario, rutas /usuarios), no una "persona"; "persona" queda
-- para la persona natural o jurídica del SRI. Solo cambian textos y la ruta de la pantalla; los datos y las relaciones no.

update opcion_menu
   set ruta = 'usuarios', etiqueta = 'Usuarios y permisos'
 where modulo = 'administracion-accesos' and ruta = 'personas';

update rol set descripcion = 'Base de todo usuario autenticado: su propia cuenta' where codigo = 'USUARIO';
update rol set descripcion = 'Todo lo de la empresa, incluida la gestión de usuarios y api-keys' where codigo = 'ADMIN';

comment on table usuario is 'Cuenta de usuario que inicia sesión y administra empresas y api-keys.';
comment on table usuario_empresa_rol is 'Rol de un usuario en una empresa (ADMIN, OPERADOR o LECTURA) y, si se informa, el establecimiento y punto de emisión desde donde puede emitir. Una fila por usuario y empresa.';
comment on table usuario_empresa_rol_permiso is 'Excepciones sobre el rol de un usuario en una empresa (la fila de usuario_empresa_rol): CONCEDER agrega un permiso y DENEGAR lo quita.';
comment on column usuario_empresa_rol_permiso.usuario_empresa_rol_id is 'Fila de usuario_empresa_rol (usuario + empresa) a la que aplica la excepción.';
comment on table rol is 'Roles. USUARIO es la base de todo usuario autenticado (su cuenta); los demás se asignan por empresa en usuario_empresa_rol.';
