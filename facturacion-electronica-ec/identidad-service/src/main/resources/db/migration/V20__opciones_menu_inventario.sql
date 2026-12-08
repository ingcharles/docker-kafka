-- Pantallas del micro inventario: ítems (con el kárdex de cada producto) y categorías. Ver es de quien tenga
-- inventario:read; crear y cambiar los valida inventario-service (api-key con escritura).
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('inventario', 'items', 'Ítems y kárdex', 10, 'inventario:read', 'inventario'),
    ('inventario', 'categorias', 'Categorías', 20, 'inventario:read', 'catalogo')
on conflict do nothing;
