package com.facturacion.orquestacion.infrastructure.persistence.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.orquestacion.domain.model.entity.PasoSaga;
import com.facturacion.orquestacion.infrastructure.persistence.entity.PasoSagaEntity;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface PasoSagaMapper {

    PasoSagaEntity toEntity(PasoSaga domain);

    PasoSaga toDomain(PasoSagaEntity entity);
}
