-- Un miembro de la empresa puede quedar acotado a un establecimiento (y, opcionalmente, a un punto de emisión dentro
-- de él): por ejemplo, un cajero que solo emite desde su caja. Nullable: sin valor no hay restricción.
-- El token web que recibe el navegador hereda este alcance (ver TokenWebService).
alter table usuario_empresa_rol add column establecimiento varchar(3);
alter table usuario_empresa_rol add column punto_emision varchar(3);

comment on column usuario_empresa_rol.establecimiento is 'Si se informa, el usuario solo puede emitir desde ese establecimiento (3 dígitos). Vacío = sin restricción.';
comment on column usuario_empresa_rol.punto_emision is 'Si se informa, el usuario solo puede emitir desde ese punto de emisión dentro del establecimiento. Requiere establecimiento.';
