package com.facturacion.comprobantes.application.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;

import com.facturacion.comprobantes.application.dto.PagoSuscripcionResponse;
import com.facturacion.comprobantes.application.dto.SuscripcionResponse;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.vo.PagoSuscripcion;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface SuscripcionResponseMapper {

    @Mapping(target = "disponibles", expression = "java(suscripcion.calcularDisponibles())")
    @Mapping(target = "saldo", expression = "java(suscripcion.calcularSaldo())")
    SuscripcionResponse toResponse(Suscripcion suscripcion);

    PagoSuscripcionResponse toResponse(PagoSuscripcion pago);
}
