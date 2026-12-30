package com.facturacion.identidad.application.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;

import com.facturacion.identidad.application.dto.AltaSegundoFactorResponse;
import com.facturacion.identidad.application.dto.SesionSegundoFactorResponse;
import com.facturacion.identidad.application.dto.TokenResponse;
import com.facturacion.identidad.domain.model.valueobject.AltaSegundoFactor;
import com.facturacion.identidad.domain.model.valueobject.DesafioSegundoFactor;
import com.facturacion.identidad.domain.model.valueobject.SesionSegundoFactor;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface SegundoFactorResponseMapper {

    @Mapping(target = "token", ignore = true)
    TokenResponse toResponse(DesafioSegundoFactor desafio);

    AltaSegundoFactorResponse toResponse(AltaSegundoFactor alta);

    SesionSegundoFactorResponse toResponse(SesionSegundoFactor sesion);
}
