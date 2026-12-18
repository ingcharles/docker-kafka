package com.facturacion.inventario.application.dto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.Set;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;

import org.junit.jupiter.api.Test;

/** La validación de los movimientos de kárdex: la cantidad es obligatoria y positiva; la bodega es opcional (si falta, la principal). */
class RegistrarMovimientoKardexRequestTest {

    private static final String CAMPO_CANTIDAD = "cantidad";
    private static final String CAMPO_COSTO = "costoUnitario";

    private final Validator validador = Validation.buildDefaultValidatorFactory().getValidator();

    private static RegistrarEntradaKardexRequest crearEntrada(BigDecimal cantidad) {
        RegistrarEntradaKardexRequest entrada = new RegistrarEntradaKardexRequest();
        entrada.setCantidad(cantidad);
        entrada.setCostoUnitario(new BigDecimal("200"));
        return entrada;
    }

    @Test
    void testDeberiaAceptarUnaEntradaSinBodegaParaUsarLaPrincipal() {
        assertTrue(validador.validate(crearEntrada(new BigDecimal("100"))).isEmpty());
    }

    @Test
    void testDeberiaRechazarUnaEntradaSinCantidadOConCantidadNoPositiva() {
        assertEquals(CAMPO_CANTIDAD, unicaViolacion(validador.validate(crearEntrada(null))));
        assertEquals(CAMPO_CANTIDAD, unicaViolacion(validador.validate(crearEntrada(BigDecimal.ZERO))));
    }

    @Test
    void testDeberiaRechazarUnaEntradaSinCostoUnitario() {
        RegistrarEntradaKardexRequest entrada = crearEntrada(new BigDecimal("1"));
        entrada.setCostoUnitario(null);
        assertEquals(CAMPO_COSTO, unicaViolacion(validador.validate(entrada)));
    }

    @Test
    void testDeberiaAceptarUnAjusteSinBodegaYRechazarUnoSinCantidad() {
        RegistrarAjusteKardexRequest ajuste = new RegistrarAjusteKardexRequest();
        ajuste.setCantidad(new BigDecimal("3"));
        ajuste.setMotivo("merma");
        assertTrue(validador.validate(ajuste).isEmpty());
        ajuste.setCantidad(null);
        assertEquals(CAMPO_CANTIDAD, unicaViolacion(validador.validate(ajuste)));
    }

    private static String unicaViolacion(Set<? extends ConstraintViolation<?>> violaciones) {
        assertEquals(1, violaciones.size());
        return violaciones.iterator().next().getPropertyPath().toString();
    }
}
