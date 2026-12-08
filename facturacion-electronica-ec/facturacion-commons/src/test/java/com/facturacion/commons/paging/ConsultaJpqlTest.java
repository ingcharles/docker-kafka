package com.facturacion.commons.paging;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

class ConsultaJpqlTest {

    @Test
    void testDeberiaIgnorarLosFiltrosVacios() {
        ConsultaJpql consulta = new ConsultaJpql().igual("estado", null).desde("fecha", null)
            .antesDe("fecha", null).empiezaCon("numero", "  ").cualquieraContiene(List.of("a"), null);

        assertEquals("1 = 1", consulta.consulta(List.of()));
        assertTrue(consulta.parametros().isEmpty());
    }

    @Test
    void testDeberiaArmarLosFiltrosConParametrosYOrden() {
        ConsultaJpql consulta = new ConsultaJpql().igual("estado", "AUTORIZADO").desde("fecha", 1)
            .antesDe("fecha", 2);

        assertEquals("1 = 1 and estado = :p0 and fecha >= :p1 and fecha < :p2 order by fecha desc, estado asc",
            consulta.consulta(List.of(new Orden("fecha", false), new Orden("estado", true))));
        assertEquals("AUTORIZADO", consulta.parametros().get("p0"));
    }

    @Test
    void testDeberiaEscaparLosComodinesDelUsuarioYBuscarSinMayusculas() {
        ConsultaJpql consulta = new ConsultaJpql().cualquieraContiene(List.of("a", "b"), "50%_Off");

        assertEquals("1 = 1 and (lower(a) like :p0 escape '\\' or lower(b) like :p0 escape '\\')",
            consulta.consulta(null));
        assertEquals("%50\\%\\_off%", consulta.parametros().get("p0"));
    }

    @Test
    void testDeberiaBuscarPorPrefijo() {
        ConsultaJpql consulta = new ConsultaJpql().empiezaCon("numero", "001-");

        assertEquals("001-%", consulta.parametros().get("p0"));
    }
}
