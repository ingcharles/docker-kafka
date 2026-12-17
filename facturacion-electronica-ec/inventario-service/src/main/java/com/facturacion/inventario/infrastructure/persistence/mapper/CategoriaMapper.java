package com.facturacion.inventario.infrastructure.persistence.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.inventario.domain.model.entity.Categoria;
import com.facturacion.inventario.infrastructure.persistence.entity.CategoriaEntity;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface CategoriaMapper {

    CategoriaEntity toEntity(Categoria domain);

    Categoria toDomain(CategoriaEntity entity);
}
