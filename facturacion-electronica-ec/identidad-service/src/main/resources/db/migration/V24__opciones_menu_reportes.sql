-- Pantalla del micro reportes: un solo lugar con todos los reportes (ventas, impuestos, retenciones, inventario...).
-- Verlos es de quien tenga reportes:read (LECTURA, OPERADOR y ADMIN); los datos los acota la API a su empresa.
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('reportes', 'consulta', 'Reportes', 10, 'reportes:read', 'reportes')
on conflict do nothing;
