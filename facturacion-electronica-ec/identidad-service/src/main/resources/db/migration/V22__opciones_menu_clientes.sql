-- Pantalla del micro clientes: listado con alta, edición y activar o desactivar. Ver es de quien tenga clientes:read;
-- crear y cambiar los valida comprobantes-service (clientes:write en el token web).
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('clientes', 'listado', 'Clientes', 10, 'clientes:read', 'clientes')
on conflict do nothing;
