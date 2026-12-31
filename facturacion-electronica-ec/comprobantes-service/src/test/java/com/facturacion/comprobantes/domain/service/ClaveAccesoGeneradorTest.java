package com.facturacion.comprobantes.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import com.facturacion.comprobantes.domain.model.enums.AmbienteSri;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;

class ClaveAccesoGeneradorTest {

    private static final String RUC = "1790012345001";

    /** 48 dígitos que terminan en los dados y son cero en todo lo demás: la suma ponderada se calcula a mano. */
    private static String armarCadena(String cola) {
        return "0".repeat(48 - cola.length()) + cola;
    }

    @Test
    void testDeberiaCalcularElDigitoVerificadorConSusDosCasosEspeciales() {
        // suma 0: 11 - 0 = 11, que se escribe 0
        assertEquals("0", ClaveAccesoGenerador.calcularDigitoVerificadorModulo11(armarCadena("")));
        // 1 × 2 = 2: 11 - 2 = 9
        assertEquals("9", ClaveAccesoGenerador.calcularDigitoVerificadorModulo11(armarCadena("1")));
        // 4 × 3 = 12: 11 - 1 = 10, que se escribe 1
        assertEquals("1", ClaveAccesoGenerador.calcularDigitoVerificadorModulo11(armarCadena("40")));
        // el peso vuelve a 2 en el séptimo dígito: 1 × 2 = 2
        assertEquals("9", ClaveAccesoGenerador.calcularDigitoVerificadorModulo11(armarCadena("1000000")));
    }

    @Test
    void testDeberiaArmarLaClaveDeCuarentaYNueveDigitosEnElOrdenDeLaFicha() {
        String clave = ClaveAccesoGenerador.generar(LocalDate.of(2026, 3, 5), TipoComprobante.FACTURA, RUC,
            AmbienteSri.PRUEBAS, "001", "002", 123L);

        assertEquals(49, clave.length());
        assertEquals("05032026" + TipoComprobante.FACTURA.codigo() + RUC + AmbienteSri.PRUEBAS.codigo() + "001002"
            + "000000123", clave.substring(0, 39));
        assertEquals(ClaveAccesoGenerador.calcularDigitoVerificadorModulo11(clave.substring(0, 48)), clave.substring(48));
    }
}
