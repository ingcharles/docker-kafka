package com.facturacion.identidad.infrastructure.persistence.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;
import org.mapstruct.MappingTarget;

import com.facturacion.identidad.domain.model.entity.SegundoFactor;
import com.facturacion.identidad.infrastructure.persistence.entity.UsuarioSegundoFactorEntity;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface SegundoFactorMapper {

    SegundoFactor toDomain(UsuarioSegundoFactorEntity entity);

    UsuarioSegundoFactorEntity toEntity(SegundoFactor domain);

    void copiar(SegundoFactor domain, @MappingTarget UsuarioSegundoFactorEntity entity);
}
