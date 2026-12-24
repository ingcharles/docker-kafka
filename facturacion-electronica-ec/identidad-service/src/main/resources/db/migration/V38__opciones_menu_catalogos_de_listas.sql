-- Pantallas de los catálogos de las listas de los combos (comprobantes-service, V38): una opción por catálogo dentro de
-- «Catálogos del SRI»; la ruta es el nombre del catálogo.
insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso)
    select 'super-administracion.catalogos.' || c.ruta, p.id, 'super-administracion', c.ruta, c.etiqueta, c.orden, 'super-administracion:read'
    from (values
        ('estado_comprobante',   'Estados de comprobante',    130),
        ('tipo_establecimiento', 'Tipos de establecimiento',  140),
        ('tipo_item',            'Tipos de ítem',             150),
        ('tipo_movimiento',      'Movimientos de kárdex',     160),
        ('efecto_permiso',       'Efectos de permiso',        170),
        ('agrupacion_reporte',   'Agrupaciones de reportes',  180)
    ) as c (ruta, etiqueta, orden)
    cross join opcion_menu p
    where p.codigo = 'super-administracion.catalogos';
