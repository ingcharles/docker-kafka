package com.facturacion.inventario.application.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;

import com.facturacion.inventario.application.dto.ExistenciaItemResponse;
import com.facturacion.inventario.domain.model.entity.Bodega;
import com.facturacion.inventario.domain.model.entity.ExistenciaBodega;

/** Existencia de una bodega + los datos de esa bodega → una fila del detalle de existencias de un ítem. */
@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface ExistenciaItemResponseMapper {

    @Mapping(target = "bodegaId", source = "bodega.id")
    @Mapping(target = "bodegaCodigo", source = "bodega.codigo")
    @Mapping(target = "bodegaNombre", source = "bodega.nombre")
    @Mapping(target = "bodegaPrincipal", source = "bodega.esPrincipal")
    ExistenciaItemResponse toResponse(ExistenciaBodega existencia, Bodega bodega);
}
