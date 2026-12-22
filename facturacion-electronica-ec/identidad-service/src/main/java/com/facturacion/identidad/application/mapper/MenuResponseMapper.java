package com.facturacion.identidad.application.mapper;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import jakarta.enterprise.context.ApplicationScoped;

import com.facturacion.identidad.application.dto.MenuResponse;
import com.facturacion.identidad.application.dto.OpcionMenuResponse;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;

/**
 * Arma el menú de un usuario como un árbol de opciones de cualquier profundidad. Una pantalla aparece si el usuario
 * tiene su permiso y el acceso de su módulo ({@code <modulo>:access}); una carpeta aparece solo si algo de lo que
 * contiene es visible. Los hermanos van ordenados por su posición.
 */
@ApplicationScoped
public class MenuResponseMapper {

    private static final String SEPARADOR_PERMISO = ":";
    private static final String ACCION_ACCESO = "access";
    private static final Comparator<OpcionMenu> ORDEN_OPCIONES =
        Comparator.comparingInt(OpcionMenu::orden).thenComparing(OpcionMenu::codigo);

    public MenuResponse convertir(String ruc, Set<String> permisos, List<OpcionMenu> opciones) {
        Map<String, List<OpcionMenu>> hijosPorPadre = new HashMap<>();
        opciones.stream().sorted(ORDEN_OPCIONES)
            .forEach(opcion -> hijosPorPadre.computeIfAbsent(opcion.padre(), codigo -> new ArrayList<>()).add(opcion));

        MenuResponse respuesta = new MenuResponse();
        respuesta.setRuc(ruc);
        respuesta.setPermisos(List.copyOf(permisos));
        respuesta.setOpciones(armarNivel(null, null, permisos, hijosPorPadre));
        return respuesta;
    }

    /** Las opciones visibles que cuelgan de {@code padre}, con lo que contienen; heredan el icono de su carpeta si no tienen. */
    private List<OpcionMenuResponse> armarNivel(String padre, String iconoDelPadre, Set<String> permisos,
            Map<String, List<OpcionMenu>> hijosPorPadre) {
        List<OpcionMenuResponse> nivel = new ArrayList<>();
        for (OpcionMenu opcion : hijosPorPadre.getOrDefault(padre, List.of())) {
            String icono = opcion.icono() != null ? opcion.icono() : iconoDelPadre;
            OpcionMenuResponse respuesta = convertirOpcion(opcion, icono);
            if (opcion.esPantalla()) {
                if (esVisible(permisos, opcion)) {
                    nivel.add(respuesta);
                }
                continue;
            }
            respuesta.setOpciones(armarNivel(opcion.codigo(), icono, permisos, hijosPorPadre));
            if (!respuesta.getOpciones().isEmpty()) {
                nivel.add(respuesta);
            }
        }
        return nivel;
    }

    private boolean esVisible(Set<String> permisos, OpcionMenu pantalla) {
        return permisos.contains(pantalla.permiso()) && permisos.contains(pantalla.modulo() + SEPARADOR_PERMISO + ACCION_ACCESO);
    }

    private OpcionMenuResponse convertirOpcion(OpcionMenu opcion, String icono) {
        OpcionMenuResponse respuesta = new OpcionMenuResponse();
        respuesta.setCodigo(opcion.codigo());
        respuesta.setEtiqueta(opcion.etiqueta());
        respuesta.setIcono(icono);
        respuesta.setModulo(opcion.modulo());
        respuesta.setRuta(opcion.ruta());
        respuesta.setPermiso(opcion.permiso());
        respuesta.setOpciones(new ArrayList<>());
        return respuesta;
    }
}
