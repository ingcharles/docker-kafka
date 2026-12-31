-- Planes de emisión: el super administrador define los planes y registra suscripciones y pagos; cada empresa ve su cupo.
insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso, icono)
    select 'super-administracion.suscripciones', p.id, 'super-administracion', 'suscripciones', 'Suscripciones y pagos', 6, 'super-administracion:read', 'factura'
    from opcion_menu p
    where p.codigo = 'plataforma';

insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso)
    select 'super-administracion.catalogos.plan', p.id, 'super-administracion', 'plan', 'Planes', 0, 'super-administracion:read'
    from opcion_menu p
    where p.codigo = 'super-administracion.catalogos';

insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso, requiere_empresa)
    select 'configuracion-empresa.mi-plan', p.id, 'configuracion-empresa', 'mi-plan', 'Mi plan', 70, 'configuracion-empresa:read', true
    from opcion_menu p
    where p.codigo = 'mi-empresa';

-- Los catálogos, en orden alfabético sin distinguir tildes.
update opcion_menu o
    set orden = a.posicion * 10
    from (
        select h.id, row_number() over (order by translate(lower(h.etiqueta), 'áéíóúüñ', 'aeiouun')) as posicion
        from opcion_menu h
        join opcion_menu p on p.id = h.padre_id
        where p.codigo = 'super-administracion.catalogos'
    ) a
    where o.id = a.id;
