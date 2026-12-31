-- Planes prepago de comprobantes: catálogo de planes, lo que cada empresa contrata, sus pagos, lo que va gastando y la
-- empresa que los factura. El control al emitir se enciende por ambiente (PLANES_HABILITADO).
create table plan (
    id                     uuid          not null default generar_uuid_v7(),
    codigo                 varchar(20)   not null,
    descripcion            varchar(100)  not null,
    categoria              varchar(50)   not null,
    periodicidad           varchar(10)   not null,
    comprobantes_incluidos numeric(9),
    precio                 numeric(12,2) not null,
    iva_codigo_porcentaje  varchar(4)    not null,
    activo                 boolean       not null default true,
    actualizado_en         timestamptz   not null default now(),
    constraint plan_pkey primary key (id),
    constraint uq_plan_codigo unique (codigo),
    constraint ck_plan_periodicidad check (periodicidad in ('MENSUAL', 'ANUAL')),
    constraint ck_plan_comprobantes check (comprobantes_incluidos > 0),
    constraint ck_plan_precio check (precio >= 0)
);

comment on table plan is 'Catálogo de planes prepago que se venden a las empresas.';
comment on column plan.id is 'Identificador de la fila (UUID v7). La clave natural es codigo.';
comment on column plan.codigo is 'Código del plan; va como código principal en la factura.';
comment on column plan.descripcion is 'Nombre del plan.';
comment on column plan.categoria is 'Grupo comercial al que pertenece (p. ej. Emprendedor, Pyme, Corporativo).';
comment on column plan.periodicidad is 'Duración de la vigencia: MENSUAL o ANUAL.';
comment on column plan.comprobantes_incluidos is 'Comprobantes que se pueden emitir en la vigencia; null = sin tope.';
comment on column plan.precio is 'Precio en dólares sin IVA; 0 = cortesía (se activa sin pago).';
comment on column plan.iva_codigo_porcentaje is 'Código de la tarifa de IVA (tarifa_impuesto.codigo_porcentaje) con la que se factura.';
comment on column plan.activo is 'false: no se puede contratar.';
comment on column plan.actualizado_en is 'Última modificación de la fila.';

create table suscripcion (
    id                     uuid          not null default generar_uuid_v7(),
    ruc                    varchar(13)   not null,
    establecimiento        varchar(3),
    plan_codigo            varchar(20)   not null references plan (codigo),
    plan_descripcion       varchar(100)  not null,
    periodicidad           varchar(10)   not null,
    comprobantes_incluidos integer,
    consumidos             integer       not null default 0,
    precio                 numeric(12,2) not null,
    iva_codigo_porcentaje  varchar(4)    not null,
    total                  numeric(12,2) not null,
    pagado                 numeric(12,2) not null default 0,
    estado                 varchar(20)   not null,
    vigente_desde          date,
    vigente_hasta          date,
    comprador_razon_social varchar(300)  not null,
    comprador_direccion    varchar(300),
    comprador_correo       varchar(300),
    factura_id             uuid,
    creado_por             uuid,
    creado_en              timestamptz   not null default now(),
    actualizado_en         timestamptz   not null default now(),
    constraint suscripcion_pkey primary key (id),
    constraint ck_suscripcion_estado check (estado in ('PENDIENTE_PAGO', 'ACTIVA', 'ANULADA'))
);

create index ix_suscripcion_ruc on suscripcion (ruc, estado, vigente_hasta);

comment on table suscripcion is 'Plan contratado por una empresa o por uno de sus establecimientos.';
comment on column suscripcion.id is 'Identificador (UUID v7).';
comment on column suscripcion.ruc is 'Empresa que contrata.';
comment on column suscripcion.establecimiento is 'Establecimiento que puede gastarla; null = cualquiera de la empresa.';
comment on column suscripcion.plan_codigo is 'Plan contratado.';
comment on column suscripcion.plan_descripcion is 'Nombre del plan al contratarlo.';
comment on column suscripcion.periodicidad is 'MENSUAL o ANUAL, copiada del plan.';
comment on column suscripcion.comprobantes_incluidos is 'Cupo contratado; null = sin tope.';
comment on column suscripcion.consumidos is 'Comprobantes emitidos con ella, menos los devueltos.';
comment on column suscripcion.precio is 'Precio sin IVA al contratar, en dólares.';
comment on column suscripcion.iva_codigo_porcentaje is 'Tarifa de IVA con la que se factura.';
comment on column suscripcion.total is 'Precio más IVA: lo que hay que pagar.';
comment on column suscripcion.pagado is 'Suma de pagos (valor más retenido).';
comment on column suscripcion.estado is 'PENDIENTE_PAGO, ACTIVA o ANULADA. Una activa vencida sigue ACTIVA: manda vigente_hasta.';
comment on column suscripcion.vigente_desde is 'Primer día en que se puede gastar; null sin activar.';
comment on column suscripcion.vigente_hasta is 'Último día (incluido); null sin activar.';
comment on column suscripcion.comprador_razon_social is 'Razón social a la que se factura.';
comment on column suscripcion.comprador_direccion is 'Dirección del comprador en la factura.';
comment on column suscripcion.comprador_correo is 'Correo al que llega la factura.';
comment on column suscripcion.factura_id is 'Comprobante con el que se facturó; null sin facturar (pendiente o sin precio).';
comment on column suscripcion.creado_por is 'Usuario (super administrador) que la registró.';
comment on column suscripcion.creado_en is 'Cuándo se contrató.';
comment on column suscripcion.actualizado_en is 'Último cambio.';

create table pago_suscripcion (
    id             uuid          not null default generar_uuid_v7(),
    suscripcion_id uuid          not null references suscripcion (id),
    forma_pago     varchar(2)    not null,
    valor          numeric(12,2) not null,
    valor_retenido numeric(12,2) not null default 0,
    referencia     varchar(100),
    pagado_en      date          not null,
    registrado_por uuid,
    creado_en      timestamptz   not null default now(),
    constraint pago_suscripcion_pkey primary key (id),
    constraint ck_pago_suscripcion_valores check (valor >= 0 and valor_retenido >= 0 and valor + valor_retenido > 0)
);

create index ix_pago_suscripcion_suscripcion on pago_suscripcion (suscripcion_id);

comment on table pago_suscripcion is 'Pagos recibidos por una suscripción.';
comment on column pago_suscripcion.id is 'Identificador (UUID v7).';
comment on column pago_suscripcion.suscripcion_id is 'Suscripción que se paga.';
comment on column pago_suscripcion.forma_pago is 'Forma de pago del SRI (catálogo forma_pago).';
comment on column pago_suscripcion.valor is 'Dinero recibido, en dólares.';
comment on column pago_suscripcion.valor_retenido is 'Retención que hizo el cliente; también cancela la deuda.';
comment on column pago_suscripcion.referencia is 'Número de transferencia, comprobante o transacción.';
comment on column pago_suscripcion.pagado_en is 'Fecha del pago.';
comment on column pago_suscripcion.registrado_por is 'Usuario que lo registró.';
comment on column pago_suscripcion.creado_en is 'Cuándo se registró.';

create table consumo_suscripcion (
    id             uuid        not null default generar_uuid_v7(),
    suscripcion_id uuid        not null references suscripcion (id),
    comprobante_id uuid        not null,
    consumido_en   timestamptz not null default now(),
    devuelto_en    timestamptz,
    constraint consumo_suscripcion_pkey primary key (id),
    constraint uq_consumo_suscripcion_comprobante unique (comprobante_id)
);

create index ix_consumo_suscripcion_suscripcion on consumo_suscripcion (suscripcion_id);

comment on table consumo_suscripcion is 'Con qué suscripción se emitió cada comprobante.';
comment on column consumo_suscripcion.id is 'Identificador (UUID v7).';
comment on column consumo_suscripcion.suscripcion_id is 'Suscripción descontada.';
comment on column consumo_suscripcion.comprobante_id is 'Comprobante emitido.';
comment on column consumo_suscripcion.consumido_en is 'Cuándo se descontó.';
comment on column consumo_suscripcion.devuelto_en is 'Cuándo se devolvió el cupo porque el comprobante nunca se autorizó; null si cuenta.';

create table emisor_planes (
    id                                   uuid        not null default generar_uuid_v7(),
    unica                                boolean     not null default true,
    ruc                                  varchar(13) not null,
    razon_social                         varchar(300) not null,
    nombre_comercial                     varchar(300),
    direccion_matriz                     varchar(300) not null,
    direccion_establecimiento            varchar(300),
    obligado_contabilidad                boolean     not null default false,
    contribuyente_especial               boolean     not null default false,
    numero_contribuyente_especial        varchar(13),
    es_gran_contribuyente                boolean     not null default false,
    numero_resolucion_gran_contribuyente varchar(50),
    agente_retencion                     varchar(8),
    regimen_rimpe                        varchar(20),
    ambiente                             varchar(10) not null,
    establecimiento                      varchar(3)  not null,
    punto_emision                        varchar(3)  not null,
    actualizado_por                      uuid,
    actualizado_en                       timestamptz not null default now(),
    constraint emisor_planes_pkey primary key (id),
    constraint uq_emisor_planes_unica unique (unica),
    constraint ck_emisor_planes_unica check (unica)
);

comment on table emisor_planes is 'Empresa de la plataforma que factura los planes; una sola fila.';
comment on column emisor_planes.id is 'Identificador (UUID v7).';
comment on column emisor_planes.unica is 'Siempre true: impide una segunda fila.';
comment on column emisor_planes.ruc is 'RUC del emisor; sus propias emisiones no gastan cupo.';
comment on column emisor_planes.razon_social is 'Razón social.';
comment on column emisor_planes.nombre_comercial is 'Nombre comercial.';
comment on column emisor_planes.direccion_matriz is 'Dirección de la matriz.';
comment on column emisor_planes.direccion_establecimiento is 'Dirección del establecimiento emisor.';
comment on column emisor_planes.obligado_contabilidad is 'Obligado a llevar contabilidad.';
comment on column emisor_planes.contribuyente_especial is 'Es contribuyente especial.';
comment on column emisor_planes.numero_contribuyente_especial is 'Resolución de contribuyente especial.';
comment on column emisor_planes.es_gran_contribuyente is 'Es gran contribuyente.';
comment on column emisor_planes.numero_resolucion_gran_contribuyente is 'Resolución de gran contribuyente.';
comment on column emisor_planes.agente_retencion is 'Resolución de agente de retención.';
comment on column emisor_planes.regimen_rimpe is 'RIMPE o NEGOCIO_POPULAR; null en el régimen general.';
comment on column emisor_planes.ambiente is 'Ambiente del SRI: PRUEBAS o PRODUCCION.';
comment on column emisor_planes.establecimiento is 'Establecimiento desde el que factura.';
comment on column emisor_planes.punto_emision is 'Punto de emisión con el que factura.';
comment on column emisor_planes.actualizado_por is 'Usuario que la configuró.';
comment on column emisor_planes.actualizado_en is 'Última modificación.';

-- Planes de ejemplo, inactivos: se ajusta el precio y el cupo y se activan en Catálogos > Planes.
insert into plan (codigo, descripcion, categoria, periodicidad, comprobantes_incluidos, precio, iva_codigo_porcentaje, activo)
values
    ('EMPRENDE_MENSUAL', 'Emprendedor mensual', 'Emprendedor', 'MENSUAL',   50,   5.00, '4', false),
    ('EMPRENDE_ANUAL',   'Emprendedor anual',   'Emprendedor', 'ANUAL',    600,  50.00, '4', false),
    ('PYME_MENSUAL',     'Pyme mensual',        'Pyme',        'MENSUAL',  500,  20.00, '4', false),
    ('PYME_ANUAL',       'Pyme anual',          'Pyme',        'ANUAL',   6000, 200.00, '4', false),
    ('CORPORATIVO',      'Corporativo sin tope', 'Corporativo', 'ANUAL',  null, 500.00, '4', false);
