-- El estado de cada paso de la saga se guardaba en inglés (RECEIVED | SENT): pasa a español.
update saga_step set status = 'RECIBIDO' where status = 'RECEIVED';
update saga_step set status = 'ENVIADO' where status = 'SENT';

comment on column saga_step.status is 'Qué fue el paso: RECIBIDO (evento recibido de otro servicio), ENVIADO (comando enviado a otro servicio) o NOTA (anotación de auditoría sin mensaje de Kafka, p. ej. un reintento automático).';
