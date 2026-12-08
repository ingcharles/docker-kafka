-- Llave primaria de una columna (id UUID v7, ordenado por hora de creación) en las tablas que tenían llave compuesta, y
-- vigencias sin solapamiento en los catálogos versionados. La clave natural de antes sigue siendo única (restricción
-- uq_*) y es la que usan el código y PUT /catalogos para identificar una fila; el id es solo la identidad de la fila.

create or replace function generar_uuid_v7() returns uuid
    language sql volatile parallel safe
as $$
    select encode(
        set_bit(set_bit(
            overlay(uuid_send(gen_random_uuid())
                placing substring(int8send(floor(extract(epoch from clock_timestamp()) * 1000)::bigint) from 3)
                from 1 for 6),
            52, 1), 53, 1),
        'hex')::uuid
$$;

comment on function generar_uuid_v7() is 'UUID versión 7 (RFC 9562): 48 bits de milisegundos y el resto aleatorio. Los ids nuevos quedan al final del índice de la llave primaria. La aplicación usa el equivalente UuidV7.generar() de facturacion-commons.';

-- limite_configuracion -------------------------------------------------------------------------------------------
alter table limite_configuracion add column id uuid not null default generar_uuid_v7();
alter table limite_configuracion drop constraint limite_configuracion_pkey;
alter table limite_configuracion add primary key (id);
alter table limite_configuracion add constraint uq_limite_configuracion_ruc_operacion unique (ruc, operacion);
comment on column limite_configuracion.id is 'Identidad de la fila (UUID v7). La clave natural es (ruc, operacion), única.';

-- retencion -------------------------------------------------------------------------------------------------------
alter table retencion add column id uuid not null default generar_uuid_v7();
alter table retencion drop constraint retencion_pkey;
alter table retencion add primary key (id);
alter table retencion add constraint uq_retencion_clave unique (impuesto_codigo, codigo, vigente_desde);
comment on column retencion.id is 'Identidad de la fila (UUID v7). La clave natural es (impuesto_codigo, codigo, vigente_desde), única.';

-- tarifa_impuesto ---------------------------------------------------------------------------------------------------
alter table tarifa_impuesto add column id uuid not null default generar_uuid_v7();
alter table tarifa_impuesto drop constraint tarifa_impuesto_pkey;
alter table tarifa_impuesto add primary key (id);
alter table tarifa_impuesto add constraint uq_tarifa_impuesto_clave unique (impuesto_codigo, codigo_porcentaje, tipo_tarifa, vigente_desde);
comment on column tarifa_impuesto.id is 'Identidad de la fila (UUID v7). La clave natural es (impuesto_codigo, codigo_porcentaje, tipo_tarifa, vigente_desde), única.';

-- Vigencias sin solapamiento -----------------------------------------------------------------------------------------
-- Dos filas activas del mismo código no pueden estar vigentes el mismo día (vigente_hasta es inclusiva y vacía = sin fin).
-- Se valida con un disparador y no con EXCLUDE USING gist porque eso exige la extensión btree_gist, que solo puede
-- instalar un superusuario y los roles de los servicios no lo son. El bloqueo asesor serializa las altas concurrentes
-- del mismo código, así que la regla se cumple aunque dos personas editen a la vez. SQLSTATE 23P01 = exclusion_violation.
create or replace function validar_vigencia_retencion() returns trigger
    language plpgsql
as $$
begin
    if not new.activo then
        return new;
    end if;
    perform pg_advisory_xact_lock(hashtextextended('retencion:' || new.impuesto_codigo || ':' || new.codigo, 0));
    if exists (select 1 from retencion r
               where r.impuesto_codigo = new.impuesto_codigo and r.codigo = new.codigo and r.activo and r.id <> new.id
                 and daterange(r.vigente_desde, r.vigente_hasta, '[]') && daterange(new.vigente_desde, new.vigente_hasta, '[]')) then
        raise exception using errcode = '23P01',
            message = format('La vigencia de la retención %s/%s desde %s se solapa con otra fila activa del mismo código',
                             new.impuesto_codigo, new.codigo, new.vigente_desde);
    end if;
    return new;
end
$$;

comment on function validar_vigencia_retencion() is 'Impide que dos filas activas de la misma retención (impuesto_codigo, codigo) se solapen en el tiempo.';

create trigger trg_retencion_vigencia
    before insert or update of impuesto_codigo, codigo, vigente_desde, vigente_hasta, activo on retencion
    for each row execute function validar_vigencia_retencion();

create or replace function validar_vigencia_tarifa_impuesto() returns trigger
    language plpgsql
as $$
begin
    if not new.activo then
        return new;
    end if;
    perform pg_advisory_xact_lock(hashtextextended(
        'tarifa_impuesto:' || new.impuesto_codigo || ':' || new.codigo_porcentaje || ':' || new.tipo_tarifa, 0));
    if exists (select 1 from tarifa_impuesto t
               where t.impuesto_codigo = new.impuesto_codigo and t.codigo_porcentaje = new.codigo_porcentaje
                 and t.tipo_tarifa = new.tipo_tarifa and t.activo and t.id <> new.id
                 and daterange(t.vigente_desde, t.vigente_hasta, '[]') && daterange(new.vigente_desde, new.vigente_hasta, '[]')) then
        raise exception using errcode = '23P01',
            message = format('La vigencia de la tarifa %s/%s (%s) desde %s se solapa con otra fila activa de la misma tarifa',
                             new.impuesto_codigo, new.codigo_porcentaje, new.tipo_tarifa, new.vigente_desde);
    end if;
    return new;
end
$$;

comment on function validar_vigencia_tarifa_impuesto() is 'Impide que dos filas activas de la misma tarifa (impuesto_codigo, codigo_porcentaje, tipo_tarifa) se solapen en el tiempo.';

create trigger trg_tarifa_impuesto_vigencia
    before insert or update of impuesto_codigo, codigo_porcentaje, tipo_tarifa, vigente_desde, vigente_hasta, activo on tarifa_impuesto
    for each row execute function validar_vigencia_tarifa_impuesto();
