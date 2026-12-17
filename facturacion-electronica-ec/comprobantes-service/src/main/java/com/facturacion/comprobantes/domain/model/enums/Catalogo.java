package com.facturacion.comprobantes.domain.model.enums;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/**
 * Los catálogos que administra este servicio: los del SRI (Tablas 3, 6, 16, 17, 19, 20, 24 y el sustento del ATS) y las
 * unidades de medida de los ítems.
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
    UNIDAD_MEDIDA("unidad_medida");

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
