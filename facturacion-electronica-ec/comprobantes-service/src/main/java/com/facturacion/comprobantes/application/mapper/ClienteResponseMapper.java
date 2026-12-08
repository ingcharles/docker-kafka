package com.facturacion.comprobantes.application.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.comprobantes.application.dto.ClienteResponse;
import com.facturacion.comprobantes.domain.model.entity.Cliente;

/** Dominio → DTO de respuesta de Cliente. */
@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface ClienteResponseMapper {

    ClienteResponse toResponse(Cliente domain);
}
