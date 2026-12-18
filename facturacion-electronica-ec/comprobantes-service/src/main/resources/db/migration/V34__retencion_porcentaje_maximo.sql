-- Hay códigos de retención sin un porcentaje único: el SRI publica "varios porcentajes", "12 o 14", "1 a 2" o una lista según el
-- convenio de doble imposición. Con porcentaje_maximo la fila admite cualquier porcentaje entre porcentaje (mínimo) y
-- porcentaje_maximo; sin él, el porcentaje es exactamente el de la fila.
alter table retencion add column porcentaje_maximo numeric(5,2);
alter table retencion add constraint chk_retencion_porcentaje_maximo
    check (porcentaje_maximo is null or (porcentaje_maximo >= porcentaje and porcentaje_maximo <= 100));
comment on column retencion.porcentaje_maximo is 'Tope del porcentaje cuando el código admite un rango (porcentaje es el mínimo); null = el porcentaje es exactamente porcentaje.';
