package com.facturacion.inventario.infrastructure.persistence.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.inventario.domain.model.entity.Bodega;
import com.facturacion.inventario.infrastructure.persistence.entity.BodegaEntity;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface BodegaMapper {

    BodegaEntity toEntity(Bodega domain);

    Bodega toDomain(BodegaEntity entity);
}
