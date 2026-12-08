-- Pantallas del micro configuracion-empresa: datos de la empresa, establecimientos con sus puntos de emisión, y
-- certificado de firma con el logo del RIDE. Ver lo pueden todos los roles de la empresa; cambiar es de ADMIN
-- (configuracion-empresa:write), y la API de firma-electronica lo valida aparte.
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('configuracion-empresa', 'datos', 'Datos de la empresa', 10, 'configuracion-empresa:read', 'empresa'),
    ('configuracion-empresa', 'establecimientos', 'Establecimientos', 20, 'configuracion-empresa:read', 'catalogo'),
    ('configuracion-empresa', 'certificado', 'Certificado y logo', 30, 'configuracion-empresa:read', 'llave')
on conflict do nothing;
