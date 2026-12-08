-- Pantallas de los micros de emisión y de consulta de comprobantes. Emitir exige emision-comprobantes:write (no basta
-- con verlo); el detalle de un comprobante se abre desde el listado (consulta-comprobantes/comprobantes/<id>).
insert into opcion_menu (modulo, ruta, etiqueta, orden, permiso, icono) values
    ('emision-comprobantes', 'factura', 'Nueva factura', 10, 'emision-comprobantes:write', 'factura'),
    ('consulta-comprobantes', 'comprobantes', 'Comprobantes emitidos', 10, 'consulta-comprobantes:read', 'buscar')
on conflict do nothing;
