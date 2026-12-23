-- «Catálogos del SRI» deja de ser una pantalla con un selector y pasa a ser una carpeta del menú con una pantalla por catálogo
-- (la ruta es el nombre del catálogo, el mismo que acepta GET /catalogos/{catalogo}). Se conserva la fila y su lugar en
-- «Plataforma»: solo pierde su pantalla propia y sus hijas la reemplazan. Agregar un catálogo nuevo en el servicio exige
-- una fila aquí (o desde «Menú y pantallas»).
update opcion_menu set modulo = null, ruta = null, permiso = null
where codigo = 'super-administracion.catalogos';

insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso)
    select 'super-administracion.catalogos.' || c.ruta, p.id, 'super-administracion', c.ruta, c.etiqueta, c.orden, 'super-administracion:read'
    from (values
        ('forma_pago',          'Formas de pago',            10),
        ('tarifa_impuesto',     'Tarifas de impuesto',       20),
        ('impuesto',            'Impuestos',                 30),
        ('retencion',           'Retenciones',               40),
        ('impuesto_retencion',  'Impuestos de retención',    50),
        ('sustento_tributario', 'Sustentos tributarios',     60),
        ('tipo_identificacion', 'Tipos de identificación',   70),
        ('tipo_comprobante',    'Tipos de comprobante',      80),
        ('unidad_medida',       'Unidades de medida',        90),
        ('ambiente',            'Ambientes',                100),
        ('regimen_rimpe',       'Regímenes RIMPE',          110),
        ('estado_saga',         'Estados de saga',          120)
    ) as c (ruta, etiqueta, orden)
    cross join opcion_menu p
    where p.codigo = 'super-administracion.catalogos';
