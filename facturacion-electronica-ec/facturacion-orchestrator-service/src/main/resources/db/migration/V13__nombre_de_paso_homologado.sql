-- Los pasos mezclaban formatos (ComprobanteCreado, MARCAR_FIRMADO, StockCONFIRMAR): todos pasan a MAYUSCULAS_CON_GUION_BAJO.
-- Los códigos como ORQ-201 no tienen minúsculas y no cambian.
update saga_step set step_name = upper(regexp_replace(step_name, '([a-z0-9])([A-Z])', '\1_\2', 'g'))
 where step_name ~ '[a-z]';

comment on column saga_step.step_name is 'Nombre del paso en MAYUSCULAS_CON_GUION_BAJO (COMPROBANTE_CREADO, MARCAR_FIRMADO, FIRMAR_COMPROBANTE) o, en una nota, el código del catálogo de errores (ORQ-201).';
