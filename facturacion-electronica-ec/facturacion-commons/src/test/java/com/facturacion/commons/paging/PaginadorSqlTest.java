package com.facturacion.commons.paging;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class PaginadorSqlTest {

    @Test
    void testDeberiaNumerarElLimiteYElDesplazamientoConsecutivos() {
        assertEquals(" limit $4 offset $5", PaginadorSql.armarLimite(4));
    }

    @Test
    void testDeberiaCalcularElDesplazamientoDeUnaPaginaDeBase0() {
        assertEquals(0, PaginadorSql.calcularDesplazamiento(0, 20));
        assertEquals(40, PaginadorSql.calcularDesplazamiento(2, 20));
    }

    @Test
    void testDeberiaPedirElTotalEnLaMismaConsulta() {
        assertEquals(", count(*) over () as total_filas", PaginadorSql.SELECT_TOTAL);
    }
}
