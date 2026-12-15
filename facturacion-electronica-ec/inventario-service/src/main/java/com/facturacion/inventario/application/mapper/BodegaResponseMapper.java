package com.facturacion.inventario.application.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.inventario.application.dto.BodegaResponse;
import com.facturacion.inventario.domain.model.entity.Bodega;

/** Dominio → DTO de respuesta de Bodega. Vive en application: el mapeo a entidades JPA es de infraestructura. */
@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface BodegaResponseMapper {

    BodegaResponse toResponse(Bodega domain);
}
