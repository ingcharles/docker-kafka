package com.facturacion.comprobantes.application.mapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.facturacion.comprobantes.application.dto.ColumnaCatalogoResponse;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;

class ColumnaCatalogoResponseMapperTest {

    private final ColumnaCatalogoResponseMapper mapper = new ColumnaCatalogoResponseMapperImpl();

    @Test
    void testDeberiaDescribirLasColumnasDelSustentoTributario() {
        List<ColumnaCatalogoResponse> columnas = mapper
            .toResponses(CatalogoDef.buscar(Catalogo.SUSTENTO_TRIBUTARIO.nombre()).orElseThrow().columnas());

        assertEquals(List.of("codigo", "descripcion", "predeterminado", "activo"), columnas.stream().map(ColumnaCatalogoResponse::getNombre).toList());
        ColumnaCatalogoResponse codigo = columnas.get(0);
        assertEquals("TEXTO", codigo.getTipo());
        assertTrue(codigo.isClave());
        assertEquals(2, codigo.getMaxLong());
        ColumnaCatalogoResponse predeterminado = columnas.get(2);
        assertEquals("BOOLEANO", predeterminado.getTipo());
        assertFalse(predeterminado.isClave());
        assertEquals("false", predeterminado.getValorPorDefecto());
        assertEquals("true", columnas.get(3).getValorPorDefecto());
    }
}
