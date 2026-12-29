-- Reglas de anulación (Resoluciones NAC-DGERCGC25-00000014 y 00000017). Son columnas editables porque la norma cambia:
-- el día límite pasó de 10 a 7 en agosto de 2025.
alter table tipo_comprobante add column dia_limite_anulacion numeric(2);
alter table tipo_comprobante add column requiere_aceptacion_anulacion boolean not null default false;
alter table tipo_comprobante add constraint ck_tipo_comprobante_dia_limite
    check (dia_limite_anulacion is null or dia_limite_anulacion between 1 and 28);

update tipo_comprobante set dia_limite_anulacion = 7;
update tipo_comprobante set requiere_aceptacion_anulacion = true where clave in ('NOTA_CREDITO', 'NOTA_DEBITO', 'RETENCION');

comment on column tipo_comprobante.dia_limite_anulacion is 'Día del mes siguiente al de emisión hasta el que se puede anular en línea ante el SRI; si cae en día no laborable pasa al siguiente hábil. Vacío = sin plazo.';
comment on column tipo_comprobante.requiere_aceptacion_anulacion is 'true si el receptor debe aceptar la anulación (salvo receptores con pasaporte o identificación del exterior).';

create table feriado (
    id             uuid         not null default generar_uuid_v7(),
    fecha          date         not null,
    descripcion    varchar(100) not null,
    activo         boolean      not null default true,
    actualizado_en timestamptz  not null default now(),
    constraint feriado_pkey primary key (id),
    constraint uq_feriado_fecha unique (fecha)
);

insert into feriado (fecha, descripcion) values
    ('2027-02-08', 'Carnaval'),
    ('2027-02-09', 'Carnaval');

comment on table feriado is 'Días de descanso obligatorio entre semana; un plazo que termina en uno pasa al siguiente día hábil.';
comment on column feriado.id is 'Identificador de la fila (UUID v7, ordenado por hora de creación). La clave natural es fecha.';
comment on column feriado.fecha is 'Día no laborable.';
comment on column feriado.descripcion is 'Nombre del feriado.';
comment on column feriado.activo is 'false hace que el día vuelva a contar como hábil.';
comment on column feriado.actualizado_en is 'Última modificación de la fila.';
