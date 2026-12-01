package com.facturacion.orquestacion.infrastructure.persistence.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingConstants;

import com.facturacion.orquestacion.domain.model.entity.InstanciaSaga;
import com.facturacion.orquestacion.domain.model.enums.EstadoSaga;
import com.facturacion.orquestacion.infrastructure.persistence.entity.InstanciaSagaEntity;

@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface InstanciaSagaMapper {

    InstanciaSagaEntity toEntity(InstanciaSaga domain);

    InstanciaSaga toDomain(InstanciaSagaEntity entity);

    default String map(EstadoSaga state) {
        return state == null ? null : state.name();
    }

    default EstadoSaga mapState(String state) {
        return state == null ? null : EstadoSaga.valueOf(state);
    }
}
