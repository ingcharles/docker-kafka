-- Tablero de decisiones: primera opción de la carpeta «Reportes» para quien puede leer los reportes de ventas.
insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso)
    select 'reportes-ventas.tablero', p.id, 'reportes-ventas', 'tablero', 'Tablero', 5, 'reportes-ventas:read'
    from opcion_menu p
    where p.codigo = 'reportes';
