-- La guía de remisión se notifica a sus destinatarios (Ficha Técnica del SRI, numeral 5): cada uno puede traer su correo.
-- Es aditiva: las guías anteriores quedan sin correo por destinatario (nunca lo tuvieron).

alter table destinatario_guia_remision add column correo varchar(300);

comment on column destinatario_guia_remision.correo is 'Correo del destinatario al que se notifica la guía autorizada (uno o varios separados por coma, máximo 3). Opcional. Los de todos los destinatarios, sin repetir, forman comprobante.comprador_correo, que es el que usa la notificación.';
