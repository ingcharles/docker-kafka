package com.facturacion.commons.paging;

/**
 * Piezas de SQL para paginar una consulta nativa: la columna con el total de filas (que calcula la misma consulta, sin un
 * segundo {@code count}) y el {@code limit/offset}. El número de página es de base 0, igual que {@link PaginaRequest}.
 * Una página fuera de rango devuelve la lista vacía y total 0.
 */
public final class PaginadorSql {

    /** Alias de la columna con el total de filas del resultado completo. */
    public static final String COLUMNA_TOTAL = "total_filas";
    /** Se agrega al {@code select} (antes del {@code from}); con {@code group by} cuenta los grupos. */
    public static final String SELECT_TOTAL = ", count(*) over () as " + COLUMNA_TOTAL;

    private PaginadorSql() {
    }

    /**
     * @param indiceLimite número del parámetro ({@code $n}) que lleva el límite; el desplazamiento va en el siguiente
     * @return {@code " limit $n offset $n+1"}
     */
    public static String armarLimite(int indiceLimite) {
        return " limit $" + indiceLimite + " offset $" + (indiceLimite + 1);
    }

    /** Desplazamiento de filas de la página {@code page} (base 0) con {@code limit} filas por página. */
    public static int calcularDesplazamiento(int page, int limit) {
        return page * limit;
    }
}
