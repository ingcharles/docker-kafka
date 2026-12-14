package com.facturacion.identidad.application.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;

import com.facturacion.identidad.application.dto.EmpresaRolResponse;
import com.facturacion.identidad.domain.model.entity.EmpresaLocal;
import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.model.enums.Rol;

/** Dominio → DTO de respuesta de UsuarioEmpresaRol. Vive en application: el mapeo a entidades JPA es de infraestructura. */
@Mapper(componentModel = MappingConstants.ComponentModel.CDI)
public interface UsuarioEmpresaRolResponseMapper {

    EmpresaRolResponse toResponse(UsuarioEmpresaRol domain);

    /** Además de la asociación lleva la razón social de la empresa (puede venir sin ella si aún no se registró aquí). */
    @Mapping(target = "ruc", source = "domain.ruc")
    @Mapping(target = "razonSocial", source = "empresa.razonSocial")
    EmpresaRolResponse toResponse(UsuarioEmpresaRol domain, EmpresaLocal empresa);

    default String map(Rol rol) {
        return rol == null ? null : rol.name();
    }
}
