-- Pantallas "Nueva nota de crédito" y "Nueva nota de débito" del micro de emisión (comparten emisor, comprador y factura de
-- referencia con la factura). Emitir exige emision-comprobantes:write, igual que la factura; comprobantes-service valida cada nota
-- contra la factura que modifica.
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('emision-comprobantes', 'nota-credito', 'Nueva nota de crédito', 20, 'emision-comprobantes:write', 'factura'),
    ('emision-comprobantes', 'nota-debito', 'Nueva nota de débito', 30, 'emision-comprobantes:write', 'factura')
on conflict do nothing;
