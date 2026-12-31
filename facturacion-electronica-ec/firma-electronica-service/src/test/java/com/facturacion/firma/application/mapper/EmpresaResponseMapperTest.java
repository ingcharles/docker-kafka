package com.facturacion.firma.application.mapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import com.facturacion.firma.application.dto.EmpresaResponse;
import com.facturacion.firma.domain.model.entity.Empresa;

class EmpresaResponseMapperTest {

    private static final String TIPO_PNG = "image/png";

    private final EmpresaResponseMapper mapper = new EmpresaResponseMapperImpl();

    @Test
    void testDeberiaDecirElTipoYElTamanoDelLogoSinEntregarlo() {
        Empresa empresa = new Empresa();
        empresa.setLogo(new byte[] {1, 2, 3});
        empresa.setLogoTipo(TIPO_PNG);

        EmpresaResponse respuesta = mapper.toResponse(empresa);

        assertTrue(respuesta.isTieneLogo());
        assertEquals(TIPO_PNG, respuesta.getLogoTipo());
        assertEquals(3, respuesta.getLogoTamano());
    }

    @Test
    void testDeberiaDejarVaciosElTipoYElTamanoSinLogo() {
        EmpresaResponse respuesta = mapper.toResponse(new Empresa());

        assertFalse(respuesta.isTieneLogo());
        assertNull(respuesta.getLogoTipo());
        assertNull(respuesta.getLogoTamano());
    }
}
