package com.facturacion.commons.paging;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Arma el {@code where} y el {@code order by} de un listado con filtros opcionales: cada método ignora un valor vacío,
 * así el recurso encadena todos sus filtros sin {@code if}. Los valores siempre van como parámetros con nombre (nunca
 * concatenados) y los comodines {@code %} y {@code _} que escriba el usuario se escapan. Los nombres de campo salen del
 * código o de una lista blanca ({@link PaginaRequest#ordenar}), nunca directo del cliente.
 */
public final class ConsultaJpql {

    private static final String SIN_FILTRO = "1 = 1";
    private static final String ESCAPE = "\\";
    private static final String COMODIN = "%";
    private static final String PREFIJO_PARAMETRO = "p";

    private final StringBuilder condiciones = new StringBuilder(SIN_FILTRO);
    private final Map<String, Object> parametros = new HashMap<>();

    public ConsultaJpql igual(String campo, Object valor) {
        if (valor != null) {
            condiciones.append(" and ").append(campo).append(" = :").append(registrar(valor));
        }
        return this;
    }

    /** {@code campo >= valor} (límite inferior incluido). */
    public ConsultaJpql desde(String campo, Object valor) {
        if (valor != null) {
            condiciones.append(" and ").append(campo).append(" >= :").append(registrar(valor));
        }
        return this;
    }

    /** {@code campo < valor} (límite superior excluido: el día siguiente a un "hasta" inclusivo). */
    public ConsultaJpql antesDe(String campo, Object valor) {
        if (valor != null) {
            condiciones.append(" and ").append(campo).append(" < :").append(registrar(valor));
        }
        return this;
    }

    /** Agrega una condición fija (escrita en el código, nunca por el cliente) solo si {@code activar} es verdadero. */
    public ConsultaJpql cuando(Boolean activar, String condicion) {
        if (Boolean.TRUE.equals(activar)) {
            condiciones.append(" and (").append(condicion).append(")");
        }
        return this;
    }

    /** El campo empieza con el texto, sin distinguir mayúsculas. */
    public ConsultaJpql empiezaCon(String campo, String texto) {
        return cualquieraCoincide(List.of(campo), texto, false);
    }

    /** Alguno de los campos contiene el texto, sin distinguir mayúsculas. */
    public ConsultaJpql cualquieraContiene(List<String> campos, String texto) {
        return cualquieraCoincide(campos, texto, true);
    }

    private ConsultaJpql cualquieraCoincide(List<String> campos, String texto, boolean contiene) {
        if (texto == null || texto.isBlank()) {
            return this;
        }
        String escapado = texto.trim().toLowerCase()
            .replace(ESCAPE, ESCAPE + ESCAPE).replace(COMODIN, ESCAPE + COMODIN).replace("_", ESCAPE + "_");
        String nombre = registrar((contiene ? COMODIN : "") + escapado + COMODIN);
        condiciones.append(" and (").append(campos.stream()
            .map(campo -> "lower(" + campo + ") like :" + nombre + " escape '" + ESCAPE + "'")
            .collect(Collectors.joining(" or "))).append(")");
        return this;
    }

    /** El {@code where} (sin la palabra) más el {@code order by}, listo para {@code repository.find(...)}. */
    public String consulta(List<Orden> orden) {
        StringBuilder consulta = new StringBuilder(condiciones);
        if (orden != null && !orden.isEmpty()) {
            consulta.append(" order by ").append(orden.stream()
                .map(criterio -> criterio.campo() + (criterio.ascendente() ? " asc" : " desc"))
                .collect(Collectors.joining(", ")));
        }
        return consulta.toString();
    }

    public Map<String, Object> parametros() {
        return parametros;
    }

    private String registrar(Object valor) {
        String nombre = PREFIJO_PARAMETRO + parametros.size();
        parametros.put(nombre, valor);
        return nombre;
    }
}
