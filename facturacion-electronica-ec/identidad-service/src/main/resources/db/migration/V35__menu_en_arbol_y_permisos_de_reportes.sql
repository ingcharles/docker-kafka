-- 1) El menú es un árbol: opcion_menu se vuelve recursiva con padre_id. Una fila con modulo, ruta y permiso es una pantalla
--    (se abre en /<modulo>/<ruta>); una fila sin ellos es una carpeta que agrupa otras filas a cualquier profundidad (p. ej.
--    Reportes > Ventas > ...). Toda fila lleva un código único con el que se administra. El módulo sigue siendo la unidad
--    de permisos: la pantalla conserva su módulo y su permiso, y una carpeta puede reunir pantallas de varios módulos
--    (p. ej. «Mi empresa»).
-- 2) Los reportes tienen permisos propios por funcionalidad: tres módulos nuevos reemplazan al módulo reportes.
alter table opcion_menu add column padre_id uuid references opcion_menu (id);
alter table opcion_menu add column codigo varchar(80);
alter table opcion_menu alter column modulo drop not null;
alter table opcion_menu alter column ruta drop not null;
alter table opcion_menu alter column permiso drop not null;

-- Las pantallas que ya existían toman un código a partir de su módulo y su ruta.
update opcion_menu set codigo = modulo || '.' || replace(ruta, '/', '-');

-- Permisos de los reportes por funcionalidad: tres módulos, cada uno con access, read y write (write no se usa: los
-- reportes solo consultan). Un rol o una persona recibe cada familia por separado.
insert into modulo (codigo, etiqueta, orden, icono) values
    ('reportes-ventas',      'Reportes de ventas',                 70, 'reportes'),
    ('reportes-tributarios', 'Reportes de impuestos y control',    71, 'reportes'),
    ('reportes-inventario',  'Reportes de inventario',             72, 'reportes');

insert into permiso (codigo, modulo, accion, descripcion)
    select m.codigo || ':' || a.accion, m.codigo, a.accion,
           case a.accion when 'access' then 'Entrar al módulo ' || m.etiqueta
                         when 'read' then 'Consultar en ' || m.etiqueta
                         else 'Crear, cambiar o borrar en ' || m.etiqueta end
    from modulo m cross join (values ('access'), ('read'), ('write')) as a (accion)
    where m.codigo in ('reportes-ventas', 'reportes-tributarios', 'reportes-inventario');

-- Quien tenía reportes:access y reportes:read (los tres roles de empresa) sigue viendo todos los reportes.
insert into rol_permiso (rol, permiso)
    select rp.rol, n.codigo || ':' || split_part(rp.permiso, ':', 2)
    from rol_permiso rp
    cross join (values ('reportes-ventas'), ('reportes-tributarios'), ('reportes-inventario')) as n (codigo)
    where rp.permiso in ('reportes:access', 'reportes:read', 'reportes:write');

insert into usuario_empresa_rol_permiso (usuario_empresa_rol_id, permiso, efecto)
    select e.usuario_empresa_rol_id, n.codigo || ':' || split_part(e.permiso, ':', 2), e.efecto
    from usuario_empresa_rol_permiso e
    cross join (values ('reportes-ventas'), ('reportes-tributarios'), ('reportes-inventario')) as n (codigo)
    where e.permiso in ('reportes:access', 'reportes:read', 'reportes:write');

delete from usuario_empresa_rol_permiso where permiso like 'reportes:%';
delete from rol_permiso where permiso like 'reportes:%';
delete from opcion_menu where modulo = 'reportes';
delete from permiso where modulo = 'reportes';
delete from modulo where codigo = 'reportes';

-- Las carpetas del menú: agrupan por tarea y no por módulo. Las de reportes cuelgan de Reportes.
insert into opcion_menu (codigo, etiqueta, orden, icono) values
    ('emitir',               'Emitir',              10, 'factura'),
    ('ventas',               'Ventas',              20, 'buscar'),
    ('reportes',             'Reportes',            30, 'reportes'),
    ('inventario',           'Inventario',          40, 'inventario'),
    ('seguimiento',          'Seguimiento',         50, 'sri'),
    ('mi-empresa',           'Mi empresa',          60, 'empresa'),
    ('mi-cuenta',            'Mi cuenta',           70, 'usuario'),
    ('plataforma',           'Plataforma',          80, 'catalogo'),
    ('reportes-ventas',      'Ventas',              10, 'reportes'),
    ('reportes-tributarios', 'Impuestos y control', 20, 'reportes'),
    ('reportes-inventario',  'Inventario',          30, 'reportes');

update opcion_menu h set padre_id = p.id
from opcion_menu p
where p.codigo = 'reportes' and h.codigo in ('reportes-ventas', 'reportes-tributarios', 'reportes-inventario');

-- Las pantallas de los reportes, una por reporte (la ruta es el id del reporte). Cada una cuelga de la carpeta de su
-- familia, que se llama igual que el módulo, y pide el permiso de lectura de ese módulo.
insert into opcion_menu (codigo, padre_id, modulo, ruta, etiqueta, orden, permiso)
    select r.modulo || '.' || r.ruta, c.id, r.modulo, r.ruta, r.etiqueta, r.orden, r.modulo || ':read'
    from (values
        ('reportes-ventas',      'ventas',                     'Ventas por día o mes',            10),
        ('reportes-ventas',      'ventas-netas',               'Ventas netas',                    20),
        ('reportes-ventas',      'ventas-por-cliente',         'Ventas por cliente',              30),
        ('reportes-ventas',      'ventas-por-item',            'Ventas por producto o servicio',  40),
        ('reportes-ventas',      'ventas-por-forma-pago',      'Ventas por forma de pago',        50),
        ('reportes-ventas',      'ventas-por-establecimiento', 'Ventas por establecimiento',      60),
        ('reportes-tributarios', 'impuestos',                  'Impuestos por tarifa',            10),
        ('reportes-tributarios', 'retenciones',                'Retenciones emitidas',            20),
        ('reportes-tributarios', 'observados',                 'Comprobantes observados',         30),
        ('reportes-inventario',  'valoracion',                 'Valoración del inventario',       10),
        ('reportes-inventario',  'movimientos',                'Movimientos de inventario',       20),
        ('reportes-inventario',  'salidas',                    'Salidas de inventario',           30)
    ) as r (modulo, ruta, etiqueta, orden)
    join opcion_menu c on c.codigo = r.modulo;

-- Las demás pantallas pasan a su carpeta; su posición (orden) es dentro de ella.
update opcion_menu o set padre_id = c.id, orden = a.orden
from (values
    ('emision-comprobantes',  'factura',                    'emitir',               10),
    ('emision-comprobantes',  'nota-credito',               'emitir',               20),
    ('emision-comprobantes',  'nota-debito',                'emitir',               30),
    ('emision-comprobantes',  'liquidacion-compra',         'emitir',               40),
    ('emision-comprobantes',  'retencion',                  'emitir',               50),
    ('emision-comprobantes',  'guia-remision',              'emitir',               60),
    ('consulta-comprobantes', 'comprobantes',               'ventas',               10),
    ('clientes',              'listado',                    'ventas',               20),
    ('inventario',            'items',                      'inventario',           10),
    ('inventario',            'categorias',                 'inventario',           20),
    ('inventario',            'bodegas',                    'inventario',           30),
    ('operaciones',           'sagas',                      'seguimiento',          10),
    ('operaciones',           'correos-fallidos',           'seguimiento',          20),
    ('configuracion-empresa', 'datos',                      'mi-empresa',           10),
    ('configuracion-empresa', 'establecimientos',           'mi-empresa',           20),
    ('configuracion-empresa', 'certificado',                'mi-empresa',           30),
    ('plantillas-correo',     'plantillas',                 'mi-empresa',           40),
    ('administracion-accesos','usuarios',                   'mi-empresa',           50),
    ('cuenta-usuario',        'api-keys',                   'mi-empresa',           60),
    ('cuenta-usuario',        'empresas',                   'mi-cuenta',            10),
    ('cuenta-usuario',        'perfil',                     'mi-cuenta',            20),
    ('super-administracion',  'catalogos',                  'plataforma',           10),
    ('super-administracion',  'roles',                      'plataforma',           20),
    ('super-administracion',  'menu',                       'plataforma',           30)
) as a (modulo, ruta, carpeta, orden)
join opcion_menu c on c.codigo = a.carpeta and c.modulo is null
where o.modulo = a.modulo and o.ruta = a.ruta;

-- Una pantalla agregada a mano que no estaba en la lista queda en la plataforma hasta que se mueva desde el menú.
update opcion_menu o set padre_id = c.id
from opcion_menu c
where o.modulo is not null and o.padre_id is null and c.codigo = 'plataforma';

alter table opcion_menu alter column codigo set not null;
alter table opcion_menu add constraint uq_opcion_menu_codigo unique (codigo);
alter table opcion_menu add constraint ck_opcion_menu_padre_distinto check (padre_id is null or padre_id <> id);
alter table opcion_menu add constraint ck_opcion_menu_forma check (
    (modulo is not null and ruta is not null and permiso is not null and padre_id is not null)
    or (modulo is null and ruta is null and permiso is null));
create index ix_opcion_menu_padre on opcion_menu (padre_id);

comment on table opcion_menu is 'Árbol del menú del frontend. Una fila con modulo, ruta y permiso es una pantalla; una fila sin ellos es una carpeta que agrupa otras opciones, a cualquier profundidad. Solo ve una pantalla quien tiene su permiso.';
comment on column opcion_menu.codigo is 'Código único de la opción (minúsculas, números, puntos y guiones); con él se administra. En una pantalla suele ser <modulo>.<ruta>.';
comment on column opcion_menu.padre_id is 'Carpeta (opcion_menu.id) donde se muestra la opción; nulo en el primer nivel. Una pantalla siempre tiene padre.';
comment on column opcion_menu.modulo is 'Módulo de la pantalla (modulo.codigo); nulo en una carpeta.';
comment on column opcion_menu.ruta is 'Segmento de la URL dentro del módulo: /<modulo>/<ruta>; nulo en una carpeta.';
comment on column opcion_menu.permiso is 'Permiso (permiso.codigo) que habilita la pantalla; nulo en una carpeta, que aparece si algo de lo que contiene es visible.';
comment on column opcion_menu.orden is 'Posición entre las opciones de la misma carpeta (de menor a mayor).';
comment on column opcion_menu.icono is 'Nombre de un icono de la librería ui; si falta usa el de su carpeta.';

update modulo set etiqueta = 'Usuarios y accesos' where codigo = 'administracion-accesos';
