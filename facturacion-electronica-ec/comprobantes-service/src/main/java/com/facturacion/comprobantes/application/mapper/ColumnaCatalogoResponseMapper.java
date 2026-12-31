package com.facturacion.comprobantes.application.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.comprobantes.application.dto.ColumnaCatalogoResponse;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;

/** Columna de un catálogo del dominio → DTO de respuesta. */
@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface ColumnaCatalogoResponseMapper {

    ColumnaCatalogoResponse toResponse(CatalogoDef.Columna columna);

    List<ColumnaCatalogoResponse> toResponses(List<CatalogoDef.Columna> columnas);

    /** El catálogo referido viaja con su nombre de cable, el mismo que usa {@code GET /catalogos/{catalogo}}. */
    default String mapCatalogo(Catalogo catalogo) {
        return catalogo.nombre();
    }
}
