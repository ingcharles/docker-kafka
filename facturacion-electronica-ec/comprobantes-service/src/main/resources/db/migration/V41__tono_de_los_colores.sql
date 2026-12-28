-- Tono de cada color del catálogo: el color del RIDE (ajuste "empresa.color1") se elige de aquí y se guarda como #rrggbb.
alter table color_interfaz add column hex varchar(7);
update color_interfaz set hex = '#4338ca' where codigo = 'INDIGO';
update color_interfaz set hex = '#1d4ed8' where codigo = 'AZUL';
update color_interfaz set hex = '#0f766e' where codigo = 'TURQUESA';
update color_interfaz set hex = '#15803d' where codigo = 'VERDE';
update color_interfaz set hex = '#7e22ce' where codigo = 'MORADO';
update color_interfaz set hex = '#be185d' where codigo = 'ROSA';
update color_interfaz set hex = '#b91c1c' where codigo = 'ROJO';
update color_interfaz set hex = '#c2410c' where codigo = 'NARANJA';
update color_interfaz set hex = '#374151' where codigo = 'GRAFITO';
-- Un color agregado a mano antes de esta migración toma el índigo hasta que se le ponga el suyo.
update color_interfaz set hex = '#4338ca' where hex is null;
alter table color_interfaz alter column hex set not null;
alter table color_interfaz add constraint ck_color_interfaz_hex check (hex ~ '^#[0-9a-f]{6}$');
comment on column color_interfaz.hex is 'Tono del color en #rrggbb (minúsculas): es el que usa el RIDE.';
