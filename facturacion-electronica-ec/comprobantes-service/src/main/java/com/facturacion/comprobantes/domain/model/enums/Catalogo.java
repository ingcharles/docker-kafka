package com.facturacion.comprobantes.domain.model.enums;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/**
 * Los catálogos que administra este servicio: los del SRI (Tablas 3, 6, 16, 17, 19, 20, 24 y el sustento del ATS) y las
 * unidades de medida de los ítems, el ambiente y el régimen RIMPE de la empresa y los estados y pasos de una saga, los estados del envío al SRI y del correo, y las listas de los combos de las pantallas (estados de un comprobante, tipos, efectos y agrupaciones).
 * {@code nombre()} es el nombre de la tabla y el segmento de la URL ({@code /catalogos/{nombre}}).
 */
public enum Catalogo {

    FORMA_PAGO("forma_pago"),
    IMPUESTO("impuesto"),
    TARIFA_IMPUESTO("tarifa_impuesto"),
    TIPO_IDENTIFICACION("tipo_identificacion"),
    IMPUESTO_RETENCION("impuesto_retencion"),
    RETENCION("retencion"),
    SUSTENTO_TRIBUTARIO("sustento_tributario"),
    TIPO_COMPROBANTE("tipo_comprobante"),
    UNIDAD_MEDIDA("unidad_medida"),
    AMBIENTE("ambiente"),
    REGIMEN_RIMPE("regimen_rimpe"),
    ESTADO_SAGA("estado_saga"),
    ESTADO_PASO_SAGA("estado_paso_saga"),
    PASO_SAGA("paso_saga"),
    ESTADO_ENVIO_SRI("estado_envio_sri"),
    ESTADO_CORREO("estado_correo"),
    ESTADO_COMPROBANTE("estado_comprobante"),
    TIPO_ESTABLECIMIENTO("tipo_establecimiento"),
    TIPO_ITEM("tipo_item"),
    TIPO_MOVIMIENTO("tipo_movimiento"),
    EFECTO_PERMISO("efecto_permiso"),
    AGRUPACION_REPORTE("agrupacion_reporte"),
    COLOR_INTERFAZ("color_interfaz"),
    ANCHO_TICKET("ancho_ticket"),
    FERIADO("feriado"),
    PLAN("plan");

    private final String nombre;

    Catalogo(String nombre) {
        this.nombre = nombre;
    }

    public String nombre() {
        return nombre;
    }

    public static List<String> nombres() {
        return Arrays.stream(values()).map(Catalogo::nombre).toList();
    }

    public static Optional<Catalogo> buscarPorNombre(String nombre) {
        return Arrays.stream(values()).filter(catalogo -> catalogo.nombre.equals(nombre)).findFirst();
    }
}
