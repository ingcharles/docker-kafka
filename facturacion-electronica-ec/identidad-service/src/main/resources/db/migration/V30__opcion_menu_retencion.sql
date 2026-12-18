-- Pantalla "Nueva retención" del micro de emisión (sujeto retenido, período y documentos sustento con sus retenciones). Emitir exige
-- emision-comprobantes:write, igual que la factura.
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('emision-comprobantes', 'retencion', 'Nueva retención', 50, 'emision-comprobantes:write', 'factura')
on conflict do nothing;
