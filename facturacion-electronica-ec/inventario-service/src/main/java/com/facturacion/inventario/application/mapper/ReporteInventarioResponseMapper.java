package com.facturacion.inventario.application.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;

import com.facturacion.inventario.application.dto.MovimientoResumenResponse;
import com.facturacion.inventario.application.dto.SalidaItemResponse;
import com.facturacion.inventario.application.dto.ValoracionItemResponse;
import com.facturacion.inventario.domain.model.vo.MovimientoResumen;
import com.facturacion.inventario.domain.model.vo.SalidaItem;
import com.facturacion.inventario.domain.model.vo.ValoracionItem;

/** Dominio → DTO de respuesta de los reportes de inventario. */
@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface ReporteInventarioResponseMapper {

    @Mapping(target = "costoPromedio", expression = "java(fila.calcularCostoPromedio())")
    ValoracionItemResponse toResponse(ValoracionItem fila);

    MovimientoResumenResponse toResponse(MovimientoResumen fila);

    SalidaItemResponse toResponse(SalidaItem fila);
}
