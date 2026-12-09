-- Datos del emisor que el SRI exige en el XML y el RIDE (Anexos 21 y 22) y que hasta ahora solo llegaban en cada
-- comprobante: se guardan en la empresa para que el frontend los muestre y los envíe al emitir.
-- Corre contra el esquema "firma_electronica".
alter table empresa add column agente_retencion varchar(8);
alter table empresa add column regimen_rimpe varchar(20);
alter table empresa add constraint chk_empresa_agente_retencion
    check (agente_retencion is null or agente_retencion ~ '^[1-9][0-9]{0,7}$');
alter table empresa add constraint chk_empresa_regimen_rimpe
    check (regimen_rimpe is null or regimen_rimpe in ('RIMPE', 'NEGOCIO_POPULAR'));

comment on column empresa.agente_retencion is 'Anexo 21: número de la resolución con que la empresa fue designada agente de retención, sin ceros a la izquierda (máximo 8 dígitos). Vacío si no es agente de retención.';
comment on column empresa.regimen_rimpe is 'Anexo 22: régimen RIMPE de la empresa, RIMPE o NEGOCIO_POPULAR. Vacío si no es RIMPE.';
