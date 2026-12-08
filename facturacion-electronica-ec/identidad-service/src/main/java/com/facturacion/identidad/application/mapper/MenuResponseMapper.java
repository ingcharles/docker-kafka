package com.facturacion.identidad.application.mapper;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import jakarta.enterprise.context.ApplicationScoped;

import com.facturacion.identidad.application.dto.MenuResponse;
import com.facturacion.identidad.application.dto.ModuloMenuResponse;
import com.facturacion.identidad.application.dto.OpcionMenuResponse;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;

/**
 * Arma el menú de una persona: solo las pantallas cuyo permiso tiene y cuyo módulo puede ver (permiso
 * {@code <modulo>:access}); un módulo sin ninguna pantalla visible no aparece.
 */
@ApplicationScoped
public class MenuResponseMapper {

    private static final String SEPARADOR_PERMISO = ":";
    private static final String ACCION_ACCESO = "access";

    public MenuResponse convertir(String ruc, Set<String> permisos, List<OpcionMenu> opciones) {
        Map<String, ModuloMenuResponse> modulos = new LinkedHashMap<>();
        for (OpcionMenu opcion : opciones) {
            if (!permisos.contains(opcion.permiso()) || !permisos.contains(opcion.modulo() + SEPARADOR_PERMISO + ACCION_ACCESO)) {
                continue;
            }
            ModuloMenuResponse modulo = modulos.computeIfAbsent(opcion.modulo(), codigo -> convertirModulo(opcion));
            modulo.getOpciones().add(convertirOpcion(opcion));
        }
        MenuResponse respuesta = new MenuResponse();
        respuesta.setRuc(ruc);
        respuesta.setPermisos(List.copyOf(permisos));
        respuesta.setModulos(List.copyOf(modulos.values()));
        return respuesta;
    }

    private ModuloMenuResponse convertirModulo(OpcionMenu opcion) {
        ModuloMenuResponse modulo = new ModuloMenuResponse();
        modulo.setCodigo(opcion.modulo());
        modulo.setEtiqueta(opcion.etiquetaModulo());
        modulo.setIcono(opcion.iconoModulo());
        modulo.setOpciones(new ArrayList<>());
        return modulo;
    }

    private OpcionMenuResponse convertirOpcion(OpcionMenu opcion) {
        OpcionMenuResponse respuesta = new OpcionMenuResponse();
        respuesta.setRuta(opcion.ruta());
        respuesta.setEtiqueta(opcion.etiqueta());
        respuesta.setIcono(opcion.icono() != null ? opcion.icono() : opcion.iconoModulo());
        respuesta.setPermiso(opcion.permiso());
        return respuesta;
    }
}
