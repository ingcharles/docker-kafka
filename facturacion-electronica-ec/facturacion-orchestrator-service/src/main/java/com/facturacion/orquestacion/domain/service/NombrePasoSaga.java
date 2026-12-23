package com.facturacion.orquestacion.domain.service;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Un solo formato para el nombre de los pasos del historial de la saga: MAYUSCULAS_CON_GUION_BAJO. Los eventos llegan
 * como {@code ComprobanteCreado}, los comandos como {@code MARCAR_FIRMADO} y algunos nombres armados a mano mezclan ambos
 * ({@code StockCONFIRMAR}); aquí todos pasan a {@code COMPROBANTE_CREADO}, {@code MARCAR_FIRMADO}, {@code STOCK_CONFIRMAR}.
 * Los códigos con guion ({@code ORQ-201}) ya están en mayúsculas y quedan igual.
 */
public final class NombrePasoSaga {

    private static final Pattern LIMITE_DE_PALABRA = Pattern.compile("(?<=[a-z0-9])(?=[A-Z])");
    private static final String SEPARADOR = "_";

    private NombrePasoSaga() {
    }

    public static String normalizar(String nombre) {
        if (nombre == null) {
            return null;
        }
        return LIMITE_DE_PALABRA.matcher(nombre).replaceAll(SEPARADOR).toUpperCase(Locale.ROOT);
    }
}
