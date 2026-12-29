-- Pantalla del catálogo de feriados (corre el plazo de anulación de comprobantes).
insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso)
    select 'super-administracion.catalogos.feriado', p.id, 'super-administracion', 'feriado', 'Feriados', 0, 'super-administracion:read'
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
