-- De los niveles de V48 queda un solo plan por categoría, con el nombre comercial elegido: «Emprendedor Plus» y
-- «Corporativo Max». «Corporativo Max» es el único plan corporativo (sin tope) y reemplaza a «Corporativo sin tope».
-- Siguen inactivos hasta que se revisen precio y cupo en Catálogos > Planes. No se borra un plan activo ni uno con suscripciones.
delete from plan
 where codigo in ('EMPRENDEDOR_PRO', 'EMPRENDEDOR_MAX', 'CORPORATIVO_PLUS', 'CORPORATIVO_PRO', 'CORPORATIVO')
   and not activo
   and not exists (select 1 from suscripcion s where s.plan_codigo = plan.codigo);

-- «Emprendedor Plus» toma el cupo y el precio del nivel intermedio que se retira; «Corporativo Max», el precio del corporativo sin tope.
update plan set comprobantes_incluidos = 300, precio = 30.00 where codigo = 'EMPRENDEDOR_PLUS' and not activo;
update plan set comprobantes_incluidos = null, precio = 500.00 where codigo = 'CORPORATIVO_MAX' and not activo;
