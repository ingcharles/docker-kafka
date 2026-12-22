package com.facturacion.identidad.application.mapper;

import jakarta.enterprise.context.ApplicationScoped;

import com.facturacion.identidad.application.dto.ExcepcionPermisoResponse;
import com.facturacion.identidad.application.dto.ModuloCatalogoResponse;
import com.facturacion.identidad.application.dto.OpcionCatalogoResponse;
import com.facturacion.identidad.application.dto.PermisoCatalogoResponse;
import com.facturacion.identidad.application.dto.PermisoDeRolResponse;
import com.facturacion.identidad.application.dto.RolCatalogoResponse;
import com.facturacion.identidad.domain.model.valueobject.ExcepcionPermiso;
import com.facturacion.identidad.domain.model.valueobject.ModuloCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;
import com.facturacion.identidad.domain.model.valueobject.PermisoCatalogo;
import com.facturacion.identidad.domain.model.valueobject.PermisoDeRol;
import com.facturacion.identidad.domain.model.valueobject.RolCatalogo;

/** Dominio → DTO de respuesta del catálogo de accesos. */
@ApplicationScoped
public class AccesoResponseMapper {

    public RolCatalogoResponse convertirRol(RolCatalogo rol) {
        return new RolCatalogoResponse(rol.codigo(), rol.nombre(), rol.descripcion(), rol.sistema(), rol.asignable(), rol.permisos());
    }

    public PermisoCatalogoResponse convertirPermiso(PermisoCatalogo permiso) {
        return new PermisoCatalogoResponse(permiso.codigo(), permiso.modulo(), permiso.accion(), permiso.descripcion());
    }

    public PermisoDeRolResponse convertirPermisoDeRol(PermisoDeRol permiso) {
        return new PermisoDeRolResponse(permiso.permiso(), permiso.modulo(), permiso.accion(), permiso.descripcion(),
            permiso.asignado());
    }

    public ExcepcionPermisoResponse convertirExcepcion(ExcepcionPermiso excepcion) {
        return new ExcepcionPermisoResponse(excepcion.permiso(), excepcion.descripcion(), excepcion.efecto());
    }

    public ModuloCatalogoResponse convertirModulo(ModuloCatalogo modulo) {
        return new ModuloCatalogoResponse(modulo.codigo(), modulo.etiqueta(), modulo.orden(), modulo.icono(), modulo.opciones());
    }

    public OpcionCatalogoResponse convertirOpcion(OpcionMenu opcion) {
        return new OpcionCatalogoResponse(opcion.codigo(), opcion.padre(), opcion.modulo(), opcion.ruta(), opcion.etiqueta(),
            opcion.orden(), opcion.permiso(), opcion.icono(), opcion.hijos());
    }
}
