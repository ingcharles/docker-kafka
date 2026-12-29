-- Primer nivel: lo que se opera (emitir, ventas, inventario) antes que lo que se consulta (reportes).
update opcion_menu set orden = 30 where codigo = 'inventario' and padre_id is null;
update opcion_menu set orden = 40 where codigo = 'reportes' and padre_id is null;

-- Pantalla del catálogo de anchos de ticket.
insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso)
    select 'super-administracion.catalogos.ancho_ticket', p.id, 'super-administracion', 'ancho_ticket', 'Anchos de ticket', 0, 'super-administracion:read'
    from opcion_menu p
    where p.codigo = 'super-administracion.catalogos';

-- Los catálogos del SRI, en orden alfabético sin distinguir tildes.
update opcion_menu o
    set orden = a.posicion * 10
    from (
        select h.id, row_number() over (order by translate(lower(h.etiqueta), 'áéíóúüñ', 'aeiouun')) as posicion
        from opcion_menu h
        join opcion_menu p on p.id = h.padre_id
        where p.codigo = 'super-administracion.catalogos'
    ) a
    where o.id = a.id;

-- Plataforma: las pantallas sueltas primero y el submenú de catálogos al final.
update opcion_menu set orden = 40 where codigo = 'super-administracion.catalogos';
