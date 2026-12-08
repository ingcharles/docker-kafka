package com.facturacion.comprobantes.infrastructure.persistence.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.comprobantes.domain.model.entity.Cliente;
import com.facturacion.comprobantes.infrastructure.persistence.entity.ClienteEntity;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface ClienteMapper {

    ClienteEntity toEntity(Cliente domain);

    Cliente toDomain(ClienteEntity entity);
}
