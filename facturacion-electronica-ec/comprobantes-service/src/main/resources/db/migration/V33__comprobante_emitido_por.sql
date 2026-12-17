-- Quién emitió cada comprobante: el usuario del token con el que se llamó a la API (sesión web o api-key; la api-key guarda al
-- usuario que la creó). Hasta ahora solo se sabía el establecimiento y el punto de emisión.
alter table comprobante add column emitido_por uuid;

create index idx_comprobante_emitido_por on comprobante (empresa_ruc, emitido_por) where emitido_por is not null;

comment on column comprobante.emitido_por is 'Identificador (identidad.usuario) del usuario que emitió el comprobante, tomado del token de la llamada. null en los comprobantes anteriores a esta columna.';
