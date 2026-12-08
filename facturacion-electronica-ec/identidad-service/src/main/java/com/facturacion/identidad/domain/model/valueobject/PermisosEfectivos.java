package com.facturacion.identidad.domain.model.valueobject;

import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

import com.facturacion.identidad.domain.model.enums.EfectoPermiso;

/**
 * Los permisos con que una persona trabaja en una empresa: los de sus roles, más los que se le conceden y menos los que
 * se le deniegan. Cada permiso tiene a lo sumo una excepción (la clave es única), así que no hay empate que resolver.
 */
public final class PermisosEfectivos {

    private PermisosEfectivos() {
    }

    public static Set<String> calcular(Set<String> deLosRoles, Map<String, EfectoPermiso> excepciones) {
        Set<String> permisos = new TreeSet<>(deLosRoles);
        excepciones.forEach((permiso, efecto) -> {
            if (EfectoPermiso.CONCEDER.equals(efecto)) {
                permisos.add(permiso);
            } else {
                permisos.remove(permiso);
            }
        });
        return permisos;
    }
}
