-- =============================================================================================================
-- Accesos y menú: ejemplo real y consultas de apoyo (esquema identidad, migración V11).
--
-- Modelo (no duplica nada de lo que ya existía):
--   usuario_empresa_rol  persona + empresa + rol + alcance (ya existía). Una fila = "esta persona en esta empresa".
--   rol                  catálogo de roles (USUARIO es la base de toda persona; ADMIN, OPERADOR y LECTURA se asignan por empresa).
--   modulo / permiso     módulos del frontend y sus permisos modulo:access | modulo:read | modulo:write.
--   opcion_menu          pantallas de cada módulo y el permiso que exige cada una.
--   rol_permiso          permisos que da cada rol por defecto.
--   usuario_empresa_rol_permiso      excepciones sobre UNA fila de usuario_empresa_rol: CONCEDER agrega, DENEGAR quita.
--
-- Permisos efectivos de una persona en una empresa = permisos del rol USUARIO
--                                                  + permisos de su rol en esa empresa
--                                                  + sus CONCEDER  - sus DENEGAR.
-- La API los entrega ya calculados: GET /usuarios/me/menu?ruc=<ruc> (sin ruc, solo lo de la cuenta).
--
-- Cómo correrlo (desde la carpeta facturacion-electronica-ec, con el contenedor facturacion-db arriba):
--   docker exec -i facturacion-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
--       -v email=correo@ejemplo.test -v ruc=1722039953001' < scripts/sql/accesos_ejemplo.sql
-- Reemplaza email y ruc por una persona y una empresa a la que pertenezca. Es idempotente: se puede repetir.
-- =============================================================================================================

set search_path to identidad;

-- 1) Quién es la persona en esa empresa (la fila de usuario_empresa_rol a la que se le cuelgan las excepciones).
\echo '--- 1) Pertenencia'
select m.id as usuario_empresa_rol_id, u.email, m.ruc, m.rol, m.establecimiento, m.punto_emision
from usuario_empresa_rol m
join usuario u on u.id = m.usuario_id
where lower(u.email) = lower(:'email') and m.ruc = :'ruc';

-- 2) Permisos que le da su rol (antes de cualquier excepción).
\echo '--- 2) Permisos por defecto de su rol'
select rp.permiso
from usuario_empresa_rol m
join usuario u on u.id = m.usuario_id
join rol_permiso rp on rp.rol = m.rol
where lower(u.email) = lower(:'email') and m.ruc = :'ruc'
order by rp.permiso;

-- 3) EJEMPLO REAL: a esta persona, en esta empresa, se le quita poder crear, cambiar o borrar en inventario
--    (sigue consultando) y se le agrega poder cambiar en reportes aunque su rol (ADMIN) solo consulta.
--    DENEGAR gana sobre el rol; CONCEDER agrega sobre el rol. La clave (usuario_empresa_rol_id, permiso) es única.
\echo '--- 3) Excepciones del ejemplo'
insert into usuario_empresa_rol_permiso (usuario_empresa_rol_id, permiso, efecto)
select m.id, e.permiso, e.efecto
from usuario_empresa_rol m
join usuario u on u.id = m.usuario_id
cross join (values ('inventario:write', 'DENEGAR'), ('reportes:write', 'CONCEDER')) as e (permiso, efecto)
where lower(u.email) = lower(:'email') and m.ruc = :'ruc'
on conflict (usuario_empresa_rol_id, permiso) do update set efecto = excluded.efecto;

select e.permiso, e.efecto
from usuario_empresa_rol_permiso e
join usuario_empresa_rol m on m.id = e.usuario_empresa_rol_id
join usuario u on u.id = m.usuario_id
where lower(u.email) = lower(:'email') and m.ruc = :'ruc'
order by e.permiso;

-- 4) Para ver el resultado, consulta con la sesión de esa persona:
--      GET /identidad/api/v1/usuarios/me/menu?ruc=<ruc>
--    "permisos" ya no trae inventario:write y sí trae reportes:write.

-- 5) Para volver al rol puro (quitar las excepciones del ejemplo):
--      delete from usuario_empresa_rol_permiso e using usuario_empresa_rol m, usuario u
--      where e.usuario_empresa_rol_id = m.id and u.id = m.usuario_id
--        and lower(u.email) = lower(:'email') and m.ruc = :'ruc';

-- 6) Consultas de apoyo para quien administra los accesos.
\echo '--- 6a) Menú completo del catálogo'
select m.orden as orden_modulo, o.modulo, o.ruta, o.etiqueta, o.permiso
from opcion_menu o join modulo m on m.codigo = o.modulo
order by m.orden, o.orden;

\echo '--- 6b) Permisos por rol'
select rol, count(*) as permisos, string_agg(permiso, ', ' order by permiso) as detalle
from rol_permiso group by rol order by rol;

\echo '--- 6c) Todas las excepciones vigentes'
select u.email, m.ruc, m.rol, e.permiso, e.efecto
from usuario_empresa_rol_permiso e
join usuario_empresa_rol m on m.id = e.usuario_empresa_rol_id
join usuario u on u.id = m.usuario_id
order by u.email, m.ruc, e.permiso;
