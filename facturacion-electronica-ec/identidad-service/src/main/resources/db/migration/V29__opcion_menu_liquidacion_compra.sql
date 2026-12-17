-- Pantalla "Nueva liquidación de compra" del micro de emisión (misma forma que la factura, con el proveedor en lugar del
-- comprador). Emitir exige emision-comprobantes:write, igual que la factura.
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('emision-comprobantes', 'liquidacion-compra', 'Nueva liquidación de compra', 40, 'emision-comprobantes:write', 'factura')
on conflict do nothing;
