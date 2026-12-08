-- Pantalla del micro plantillas-correo: las plantillas propias de la empresa, su editor con vista previa y el historial.
-- Ver es de quien tenga plantillas-correo:read; guardar y eliminar los valida notificacion-service (rol ADMIN).
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('plantillas-correo', 'plantillas', 'Plantillas de correo', 10, 'plantillas-correo:read', 'correo')
on conflict do nothing;
