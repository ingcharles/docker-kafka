package com.facturacion.comprobantes.infrastructure.persistence.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;
import org.mapstruct.MappingTarget;

import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.vo.EmisorPlanes;
import com.facturacion.comprobantes.domain.model.vo.PagoSuscripcion;
import com.facturacion.comprobantes.domain.model.vo.Plan;
import com.facturacion.comprobantes.infrastructure.persistence.entity.EmisorPlanesEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.PagoSuscripcionEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.PlanEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.SuscripcionEntity;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface SuscripcionMapper {

    Suscripcion toDomain(SuscripcionEntity entity);

    SuscripcionEntity toEntity(Suscripcion domain);

    void copiar(Suscripcion domain, @MappingTarget SuscripcionEntity entity);

    Plan toDomain(PlanEntity entity);

    PagoSuscripcion toDomain(PagoSuscripcionEntity entity);

    PagoSuscripcionEntity toEntity(PagoSuscripcion domain);

    EmisorPlanes toDomain(EmisorPlanesEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "unica", constant = "true")
    void copiar(EmisorPlanes domain, @MappingTarget EmisorPlanesEntity entity);
}
