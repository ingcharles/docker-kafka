package com.facturacion.commons.paging;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.QueryParam;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ErrorNegocioException;

/**
 * Parámetros de paginación y orden de los listados: {@code ?page=0&limit=20&sort=fechaEmision,desc} (máximo 200 por
 * página). {@code sort} acepta varios criterios separados por {@code ;} ({@code sort=estado,asc;fechaEmision,desc});
 * la dirección por defecto es ascendente. Solo se acepta ordenar por los campos que cada recurso declara.
 */
public class PaginaRequest {

    private static final String SEPARADOR_CRITERIOS = ";";
    private static final String SEPARADOR_DIRECCION = ",";
    private static final String DIRECCION_DESCENDENTE = "desc";
    private static final String DIRECCION_ASCENDENTE = "asc";

    @Min(0)
    @QueryParam("page")
    @DefaultValue("0")
    private int page;

    @Min(1)
    @Max(200)
    @QueryParam("limit")
    @DefaultValue("20")
    private int limit;

    @QueryParam("sort")
    private String sort;

    public int getPage() {
        return page;
    }

    public void setPage(int page) {
        this.page = page;
    }

    public int getLimit() {
        return limit;
    }

    public void setLimit(int limit) {
        this.limit = limit;
    }

    public String getSort() {
        return sort;
    }

    public void setSort(String sort) {
        this.sort = sort;
    }

    /**
     * @param camposPermitidos nombres que el cliente puede pedir (los atributos de la consulta del recurso)
     * @param porDefecto       criterio cuando no se pide ninguno
     * @return los criterios en el orden pedido; error 400 si alguno no está en {@code camposPermitidos}
     */
    public List<Orden> ordenar(Set<String> camposPermitidos, Orden porDefecto) {
        List<Orden> criterios = new ArrayList<>();
        if (sort != null && !sort.isBlank()) {
            for (String criterio : sort.split(SEPARADOR_CRITERIOS)) {
                String[] partes = criterio.trim().split(SEPARADOR_DIRECCION);
                String campo = partes[0].trim();
                if (!camposPermitidos.contains(campo)) {
                    throw new ErrorNegocioException(ErrorComun.ORDEN_INVALIDO, campo,
                        String.join(", ", camposPermitidos.stream().sorted().toList()));
                }
                boolean descendente = partes.length > 1 && DIRECCION_DESCENDENTE.equalsIgnoreCase(partes[1].trim());
                if (partes.length > 1 && !descendente && !DIRECCION_ASCENDENTE.equalsIgnoreCase(partes[1].trim())) {
                    throw new ErrorNegocioException(ErrorComun.ORDEN_INVALIDO, criterio.trim(),
                        DIRECCION_ASCENDENTE + ", " + DIRECCION_DESCENDENTE);
                }
                criterios.add(new Orden(campo, !descendente));
            }
        }
        if (criterios.isEmpty()) {
            criterios.add(porDefecto);
        }
        return criterios;
    }
}
