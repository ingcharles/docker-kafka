package com.facturacion.comprobantes.application.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;

import com.facturacion.comprobantes.application.dto.ComprobanteObservadoResponse;
import com.facturacion.comprobantes.application.dto.EstadoConteoResponse;
import com.facturacion.comprobantes.application.dto.ImpuestoReporteResponse;
import com.facturacion.comprobantes.application.dto.RetencionReporteResponse;
import com.facturacion.comprobantes.application.dto.VentaClienteResponse;
import com.facturacion.comprobantes.application.dto.VentaEstablecimientoResponse;
import com.facturacion.comprobantes.application.dto.VentaFormaPagoResponse;
import com.facturacion.comprobantes.application.dto.VentaItemResponse;
import com.facturacion.comprobantes.application.dto.VentaNetaResponse;
import com.facturacion.comprobantes.application.dto.VentaPeriodoResponse;
import com.facturacion.comprobantes.domain.model.vo.ComprobanteObservado;
import com.facturacion.comprobantes.domain.model.vo.ConteoEstado;
import com.facturacion.comprobantes.domain.model.vo.ImpuestoAgrupado;
import com.facturacion.comprobantes.domain.model.vo.RetencionAgrupada;
import com.facturacion.comprobantes.domain.model.vo.VentaCliente;
import com.facturacion.comprobantes.domain.model.vo.VentaEstablecimiento;
import com.facturacion.comprobantes.domain.model.vo.VentaFormaPago;
import com.facturacion.comprobantes.domain.model.vo.VentaItem;
import com.facturacion.comprobantes.domain.model.vo.VentaNetaPeriodo;
import com.facturacion.comprobantes.domain.model.vo.VentaPeriodo;

/** Dominio → DTO de respuesta de los reportes. */
@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface ReporteResponseMapper {

    VentaPeriodoResponse toResponse(VentaPeriodo fila);

    @Mapping(target = "ventaNeta", expression = "java(fila.calcularVentaNeta())")
    VentaNetaResponse toResponse(VentaNetaPeriodo fila);

    ImpuestoReporteResponse toResponse(ImpuestoAgrupado fila);

    RetencionReporteResponse toResponse(RetencionAgrupada fila);

    VentaClienteResponse toResponse(VentaCliente fila);

    VentaItemResponse toResponse(VentaItem fila);

    VentaFormaPagoResponse toResponse(VentaFormaPago fila);

    VentaEstablecimientoResponse toResponse(VentaEstablecimiento fila);

    ComprobanteObservadoResponse toResponse(ComprobanteObservado fila);

    EstadoConteoResponse toResponse(ConteoEstado fila);
}
