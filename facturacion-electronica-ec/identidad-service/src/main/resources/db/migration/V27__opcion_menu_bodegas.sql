-- Pantalla de bodegas del micro inventario: dónde se guarda la existencia de los productos. Ver es de quien tenga
-- inventario:read; crear y cambiar las valida inventario-service (api-key con escritura).
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('inventario', 'bodegas', 'Bodegas', 30, 'inventario:read', 'empresa')
on conflict do nothing;
