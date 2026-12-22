-- Nombre corto para mostrar de cada rol (combos, tablas, selector de empresa). La descripción sigue diciendo qué puede hacer quien lo tiene.
alter table rol add column nombre varchar(60);

update rol set nombre = case codigo
    when 'USUARIO' then 'Usuario'
    when 'LECTURA' then 'Solo lectura'
    when 'OPERADOR' then 'Operador'
    when 'ADMIN' then 'Administrador'
    when 'SUPER_ADMIN' then 'Super administrador'
    else initcap(replace(lower(codigo), '_', ' '))
end;

alter table rol alter column nombre set not null;

comment on column rol.nombre is 'Nombre corto para mostrar (p. ej. Administrador para ADMIN). El código es el que usan las API y los tokens; la descripción explica qué puede hacer el rol.';

-- Qué roles se pueden asignar a una persona dentro de una empresa. USUARIO (la cuenta) y SUPER_ADMIN (lo define el ambiente) no.
alter table rol add column asignable boolean not null default false;
update rol set asignable = true where codigo in ('ADMIN', 'OPERADOR', 'LECTURA');
comment on column rol.asignable is 'true = se puede asignar a una persona dentro de una empresa (usuario_empresa_rol y api-keys). false = lo da el sistema (USUARIO, SUPER_ADMIN).';
