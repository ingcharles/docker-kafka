package com.facturacion.inventario.infrastructure.persistence.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.inventario.domain.model.entity.ExistenciaBodega;
import com.facturacion.inventario.infrastructure.persistence.entity.ExistenciaBodegaEntity;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface ExistenciaBodegaMapper {

    ExistenciaBodega toDomain(ExistenciaBodegaEntity entity);
}
