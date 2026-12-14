-- El módulo «operaciones-sri» nunca tuvo pantalla: sus acciones (reintentar una saga, reabrir la consulta al SRI,
-- reenviar notificaciones fallidas) van dentro de consulta-comprobantes, con su mismo permiso. Se retira del menú y de los permisos.
delete from usuario_empresa_rol_permiso where permiso in (select codigo from permiso where modulo = 'operaciones-sri');
delete from rol_permiso where permiso in (select codigo from permiso where modulo = 'operaciones-sri');
delete from opcion_menu where modulo = 'operaciones-sri';
delete from permiso where modulo = 'operaciones-sri';
delete from modulo where codigo = 'operaciones-sri';
