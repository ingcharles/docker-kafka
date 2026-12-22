-- Módulo «operaciones»: el seguimiento de las sagas de emisión de la empresa (estado y línea de tiempo de cada comprobante,
-- reintentar la que se atascó y reenviar en masa los correos fallidos). Antes esas acciones vivían sueltas dentro de
-- consulta-comprobantes (V25 retiró un módulo anterior sin pantalla); ahora tienen sus pantallas en el micro operaciones.
-- Los permisos van igual que los de consulta-comprobantes: ver es de todos los roles de empresa, actuar (reintentar, reenviar)
-- es del OPERADOR y del ADMIN. Los datos los acota la API al RUC de la empresa activa.
insert into modulo (codigo, etiqueta, orden, icono) values
    ('operaciones', 'Operaciones', 90, 'sri');

insert into permiso (codigo, modulo, accion, descripcion)
    select m.codigo || ':' || a.accion, m.codigo, a.accion,
           case a.accion when 'access' then 'Ver el módulo operaciones'
                         when 'read' then 'Consultar las sagas de emisión y sus correos fallidos'
                         else 'Reintentar una saga atascada y reenviar los correos fallidos' end
    from modulo m cross join (values ('access'), ('read'), ('write')) as a (accion)
    where m.codigo = 'operaciones';

insert into rol_permiso (rol, permiso)
    select 'LECTURA', codigo from permiso where modulo = 'operaciones' and accion in ('access', 'read');

insert into rol_permiso (rol, permiso)
    select 'OPERADOR', codigo from permiso where modulo = 'operaciones';

insert into rol_permiso (rol, permiso)
    select 'ADMIN', codigo from permiso where modulo = 'operaciones';

insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('operaciones', 'sagas', 'Sagas de emisión', 10, 'operaciones:read', 'sri'),
    ('operaciones', 'correos-fallidos', 'Correos fallidos', 20, 'operaciones:read', 'correo');
