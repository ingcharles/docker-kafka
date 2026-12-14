-- Sustento tributario del comprobante (Anexo Transaccional Simplificado, tabla 5): es el valor de
-- docSustento/codSustento de la Retención 2.0.0. Con el catálogo cargado, la emisión rechaza un código que no esté
-- aquí y activo. Los códigos nuevos o los cambios del SRI se hacen con PUT /catalogos/sustento_tributario.
insert into sustento_tributario (codigo, descripcion) values
    ('00', 'Casos especiales cuyo sustento no aplica en las opciones anteriores'),
    ('01', 'Crédito tributario para declaración de IVA (servicios y bienes distintos de inventarios y activos fijos)'),
    ('02', 'Costo o gasto para declaración de IR (servicios y bienes distintos de inventarios y activos fijos)'),
    ('03', 'Activo fijo: crédito tributario para declaración de IVA'),
    ('04', 'Activo fijo: costo o gasto para declaración de IR'),
    ('05', 'Liquidación de gastos de viaje, hospedaje y alimentación, gastos IR (a nombre de empleados y no de la empresa)'),
    ('06', 'Inventario: crédito tributario para declaración de IVA'),
    ('07', 'Inventario: costo o gasto para declaración de IR'),
    ('08', 'Valor pagado para solicitar reembolso de gasto (intermediario)'),
    ('09', 'Reembolso por siniestros'),
    ('10', 'Distribución de dividendos, beneficios o utilidades'),
    ('11', 'Convenios de débito o recaudación para instituciones del sistema financiero'),
    ('12', 'Impuestos y retenciones presuntivos'),
    ('13', 'Valores reconocidos por entidades del sector público a favor de sujetos pasivos'),
    ('14', 'Valores facturados por socios a operadoras de transporte que no constituyen gasto de la operadora')
on conflict (codigo) do nothing;
