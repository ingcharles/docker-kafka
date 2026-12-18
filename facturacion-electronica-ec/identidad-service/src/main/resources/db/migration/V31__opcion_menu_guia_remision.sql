-- Pantalla "Nueva guía de remisión" del micro de emisión (transporte y destinatarios con los bienes que se trasladan). Emitir exige
-- emision-comprobantes:write, igual que la factura.
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('emision-comprobantes', 'guia-remision', 'Nueva guía de remisión', 60, 'emision-comprobantes:write', 'factura')
on conflict do nothing;
