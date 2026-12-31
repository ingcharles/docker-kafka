package com.facturacion.comprobantes.application.mapper;

import java.time.Instant;
import java.util.UUID;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.comprobantes.application.dto.EmpresaRequest;
import com.facturacion.comprobantes.domain.model.vo.EmisorPlanes;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface EmisorPlanesMapper {

    EmisorPlanes toDomain(EmpresaRequest empresa, UUID actualizadoPor, Instant actualizadoEn);

    EmpresaRequest toEmpresaRequest(EmisorPlanes emisor);
}
