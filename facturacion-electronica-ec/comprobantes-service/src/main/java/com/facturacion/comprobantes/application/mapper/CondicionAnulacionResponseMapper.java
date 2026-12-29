package com.facturacion.comprobantes.application.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.comprobantes.application.dto.CondicionAnulacionResponse;
import com.facturacion.comprobantes.domain.model.vo.CondicionAnulacion;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface CondicionAnulacionResponseMapper {

    CondicionAnulacionResponse toResponse(CondicionAnulacion condicion);
}
