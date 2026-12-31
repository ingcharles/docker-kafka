-- De los niveles de V48 queda un solo plan por categoría, con el nombre comercial elegido: «Emprendedor Plus» (entrada) y
-- «Corporativo Max» (sin tope). Siguen inactivos hasta que se revisen precio y cupo en Catálogos > Planes.
delete from plan
 where codigo in ('EMPRENDEDOR_PRO', 'EMPRENDEDOR_MAX', 'CORPORATIVO_PLUS', 'CORPORATIVO_PRO')
   and not exists (select 1 from suscripcion s where s.plan_codigo = plan.codigo);

-- Cada uno toma el cupo y el precio del nivel intermedio que se retira.
update plan set comprobantes_incluidos = 300, precio = 30.00 where codigo = 'EMPRENDEDOR_PLUS' and not activo;
update plan set comprobantes_incluidos = 20000, precio = 350.00 where codigo = 'CORPORATIVO_MAX' and not activo;
