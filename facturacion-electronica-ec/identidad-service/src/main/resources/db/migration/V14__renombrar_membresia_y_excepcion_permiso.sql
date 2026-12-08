-- Nombres acordes a la función. Solo se renombra: los datos, los ids y las relaciones no cambian.
--   usuario_empresa_rol -> membresia_empresa : la pertenencia de una persona a una empresa (rol y alcance incluidos).
--   miembro_permiso     -> excepcion_permiso : CONCEDER/DENEGAR un permiso sobre lo que ya da el rol.

alter table usuario_empresa_rol rename to membresia_empresa;
alter table membresia_empresa rename constraint usuario_empresa_rol_pkey to membresia_empresa_pkey;
alter table membresia_empresa rename constraint uq_usuario_empresa to uq_membresia_empresa;
alter table membresia_empresa rename constraint usuario_empresa_rol_usuario_id_fkey to fk_membresia_empresa_usuario;
alter table membresia_empresa rename constraint fk_usuario_empresa_rol_rol to fk_membresia_empresa_rol;
alter index idx_usuario_empresa_rol_ruc rename to idx_membresia_empresa_ruc;

alter table miembro_permiso rename to excepcion_permiso;
alter table excepcion_permiso rename column miembro_id to membresia_id;
alter table excepcion_permiso rename constraint miembro_permiso_pkey to excepcion_permiso_pkey;
alter table excepcion_permiso rename constraint uq_miembro_permiso to uq_excepcion_permiso;
alter table excepcion_permiso rename constraint miembro_permiso_efecto_check to chk_excepcion_permiso_efecto;
alter table excepcion_permiso rename constraint miembro_permiso_miembro_id_fkey to fk_excepcion_permiso_membresia;
alter table excepcion_permiso rename constraint miembro_permiso_permiso_fkey to fk_excepcion_permiso_permiso;

comment on table membresia_empresa is 'Membresía de una persona en una empresa: su rol (ADMIN, OPERADOR o LECTURA) y, si se informa, el establecimiento y punto de emisión desde donde puede emitir. Una por usuario y empresa.';
comment on table excepcion_permiso is 'Excepciones sobre el rol de una persona en una empresa (la fila de membresia_empresa): CONCEDER agrega un permiso y DENEGAR lo quita.';
comment on column excepcion_permiso.membresia_id is 'Fila de membresia_empresa (persona + empresa) a la que aplica la excepción.';
comment on column excepcion_permiso.id is 'Identidad de la fila (UUID v7). La clave natural es (membresia_id, permiso), única.';
comment on table rol is 'Roles. USUARIO es la base de toda persona autenticada (su cuenta); los demás se asignan por empresa en membresia_empresa.';
