package com.facturacion.firma.application.mapper;

import java.util.Base64;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;

import com.facturacion.firma.application.dto.AparienciaResponse;
import com.facturacion.firma.domain.model.entity.Empresa;

/** Arma la apariencia de una empresa: el color viene de sus ajustes y el logo, de la propia empresa. */
@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface AparienciaResponseMapper {

    String FORMATO_URL_DE_DATOS = "data:%s;base64,%s";

    @Mapping(target = "claseColor", source = "claseColor")
    @Mapping(target = "logo", expression = "java(convertirAUrlDeDatos(empresa))")
    AparienciaResponse toResponse(Empresa empresa, String claseColor);

    default String convertirAUrlDeDatos(Empresa empresa) {
        return empresa.getLogo() == null ? null
            : String.format(FORMATO_URL_DE_DATOS, empresa.getLogoTipo(), Base64.getEncoder().encodeToString(empresa.getLogo()));
    }
}
