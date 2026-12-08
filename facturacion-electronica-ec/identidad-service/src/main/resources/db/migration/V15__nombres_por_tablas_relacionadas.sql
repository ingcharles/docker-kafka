-- Regla de nombres: una tabla que relaciona otras se llama con los nombres de las tablas que relaciona.
--   membresia_empresa (V14)  -> usuario_empresa_rol         : relaciona usuario, empresa y rol (vuelve a su nombre original).
--   excepcion_permiso (V14)  -> usuario_empresa_rol_permiso : relaciona usuario_empresa_rol con permiso.
-- Solo se renombra: los datos, los ids y las relaciones no cambian.

alter table membresia_empresa rename to usuario_empresa_rol;
alter table usuario_empresa_rol rename constraint membresia_empresa_pkey to usuario_empresa_rol_pkey;
alter table usuario_empresa_rol rename constraint uq_membresia_empresa to uq_usuario_empresa;
alter table usuario_empresa_rol rename constraint fk_membresia_empresa_usuario to usuario_empresa_rol_usuario_id_fkey;
alter table usuario_empresa_rol rename constraint fk_membresia_empresa_rol to fk_usuario_empresa_rol_rol;
alter index idx_membresia_empresa_ruc rename to idx_usuario_empresa_rol_ruc;

alter table excepcion_permiso rename to usuario_empresa_rol_permiso;
alter table usuario_empresa_rol_permiso rename column membresia_id to usuario_empresa_rol_id;
alter table usuario_empresa_rol_permiso rename constraint excepcion_permiso_pkey to usuario_empresa_rol_permiso_pkey;
alter table usuario_empresa_rol_permiso rename constraint uq_excepcion_permiso to uq_usuario_empresa_rol_permiso;
alter table usuario_empresa_rol_permiso rename constraint chk_excepcion_permiso_efecto to chk_usuario_empresa_rol_permiso_efecto;
alter table usuario_empresa_rol_permiso rename constraint fk_excepcion_permiso_membresia to fk_usuario_empresa_rol_permiso_usuario_empresa_rol;
alter table usuario_empresa_rol_permiso rename constraint fk_excepcion_permiso_permiso to fk_usuario_empresa_rol_permiso_permiso;

comment on table usuario_empresa_rol is 'Rol de una persona en una empresa (ADMIN, OPERADOR o LECTURA) y, si se informa, el establecimiento y punto de emisión desde donde puede emitir. Una fila por usuario y empresa.';
comment on table usuario_empresa_rol_permiso is 'Excepciones sobre el rol de una persona en una empresa (la fila de usuario_empresa_rol): CONCEDER agrega un permiso y DENEGAR lo quita.';
comment on column usuario_empresa_rol_permiso.usuario_empresa_rol_id is 'Fila de usuario_empresa_rol (persona + empresa) a la que aplica la excepción.';
comment on column usuario_empresa_rol_permiso.id is 'Identidad de la fila (UUID v7). La clave natural es (usuario_empresa_rol_id, permiso), única.';
comment on table rol is 'Roles. USUARIO es la base de toda persona autenticada (su cuenta); los demás se asignan por empresa en usuario_empresa_rol.';
