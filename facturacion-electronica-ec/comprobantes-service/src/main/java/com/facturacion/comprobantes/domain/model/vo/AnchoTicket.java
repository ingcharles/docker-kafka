package com.facturacion.comprobantes.domain.model.vo;

/**
 * Ancho del papel de una impresora de recibos: milímetros y caracteres por línea con la fuente normal. No es un enum:
 * los anchos disponibles son el catálogo {@code ancho_ticket}, así que agregar o cambiar uno no toca el código.
 *
 * @param milimetros ancho del papel (el valor del parámetro {@code ancho} de la URL)
 * @param columnas   caracteres por línea
 */
public record AnchoTicket(int milimetros, int columnas) {

    /** Nombre del parámetro de la URL (constante: también lo usa la anotación del REST). */
    public static final String PARAMETRO = "ancho";

    /** Ajuste de la empresa con el ancho (mm) de su impresora. */
    public static final String CLAVE_AJUSTE = "empresa.ancho_ticket";

    /** El que se usa si la empresa no eligió ninguno. */
    public static final int MILIMETROS_POR_DEFECTO = 80;
}
