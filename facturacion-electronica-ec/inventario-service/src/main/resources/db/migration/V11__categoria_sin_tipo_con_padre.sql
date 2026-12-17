-- La categoría solo clasifica los ítems: ya no tiene tipo (PRODUCTO, SERVICIO o AMBOS), que repetía el tipo del ítem y obligaba a
-- crear categorías duplicadas. En su lugar se organiza como árbol (Bebidas > Gaseosas) con una categoría padre opcional.
alter table categoria drop constraint chk_categoria_tipo;
alter table categoria drop column tipo;

alter table categoria add column categoria_padre_id uuid references categoria (id);
alter table categoria add constraint chk_categoria_no_es_su_propio_padre check (categoria_padre_id is null or categoria_padre_id <> id);
create index idx_categoria_padre on categoria (categoria_padre_id);

comment on column categoria.categoria_padre_id is 'Categoría de la que esta cuelga (árbol: Bebidas > Gaseosas). Opcional: sin ella es de primer nivel. Es de la misma empresa (ruc).';
