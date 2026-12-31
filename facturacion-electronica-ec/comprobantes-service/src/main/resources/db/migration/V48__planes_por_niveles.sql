-- Niveles Plus, Pro y Max para emprendedores y empresas grandes. Nacen inactivos: el precio y el cupo se revisan antes de
-- venderlos y se activan en Catálogos > Planes.
insert into plan (codigo, descripcion, categoria, periodicidad, comprobantes_incluidos, precio, iva_codigo_porcentaje, activo)
values
    ('EMPRENDEDOR_PLUS', 'Emprendedor Plus', 'Emprendedor', 'ANUAL',   100,  15.00, '4', false),
    ('EMPRENDEDOR_PRO',  'Emprendedor Pro',  'Emprendedor', 'ANUAL',   300,  30.00, '4', false),
    ('EMPRENDEDOR_MAX',  'Emprendedor Max',  'Emprendedor', 'ANUAL',  1000,  55.00, '4', false),
    ('CORPORATIVO_PLUS', 'Corporativo Plus', 'Corporativo', 'ANUAL',  5000, 150.00, '4', false),
    ('CORPORATIVO_PRO',  'Corporativo Pro',  'Corporativo', 'ANUAL', 20000, 350.00, '4', false),
    ('CORPORATIVO_MAX',  'Corporativo Max',  'Corporativo', 'ANUAL',  null, 600.00, '4', false);
