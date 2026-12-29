package com.facturacion.inventario.infrastructure.persistence.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.inventario.domain.model.entity.IngresoStock;
import com.facturacion.inventario.infrastructure.persistence.entity.IngresoStockEntity;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface IngresoStockMapper {

    IngresoStockEntity toEntity(IngresoStock domain);

    IngresoStock toDomain(IngresoStockEntity entity);
}
