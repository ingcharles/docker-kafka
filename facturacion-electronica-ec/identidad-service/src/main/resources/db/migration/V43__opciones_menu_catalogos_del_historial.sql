-- Una pantalla por cada catálogo nuevo dentro de «Catálogos del SRI».
insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso)
    select 'super-administracion.catalogos.' || c.ruta, p.id, 'super-administracion', c.ruta, c.etiqueta, c.orden, 'super-administracion:read'
    from (values
        ('estado_envio_sri',    'Estados del envío al SRI',  200),
        ('estado_correo',       'Estados del correo',        210),
        ('paso_saga',           'Pasos de la saga',          220),
        ('estado_paso_saga',    'Estados de un paso',        230)
    ) as c (ruta, etiqueta, orden)
    cross join opcion_menu p
    where p.codigo = 'super-administracion.catalogos';
