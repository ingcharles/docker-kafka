package com.facturacion.comprobantes.application.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.ReglaAnulacion;
import com.facturacion.comprobantes.domain.repository.CatalogoRepository;

/** Arma la regla de anulación de un tipo de comprobante con los catálogos de tipos y de feriados. */
@ApplicationScoped
public class ConsultaReglaAnulacion {

    private static final int FILAS_MAXIMAS = 1000;
    private static final String COL_CLAVE = "clave";
    private static final String COL_DIA_LIMITE = "dia_limite_anulacion";
    private static final String COL_REQUIERE_ACEPTACION = "requiere_aceptacion_anulacion";
    private static final String COL_FECHA = "fecha";

    private final CatalogoRepository catalogos;

    @Inject
    public ConsultaReglaAnulacion(CatalogoRepository catalogos) {
        this.catalogos = catalogos;
    }

    public Uni<ReglaAnulacion> obtener(TipoComprobante tipo) {
        // Los tipos se leen aunque estén de baja: lo ya emitido conserva sus reglas.
        return listar(Catalogo.TIPO_COMPROBANTE, false).chain(tipos -> listar(Catalogo.FERIADO, true).map(feriados -> {
            Map<String, Object> fila = tipos.stream().filter(candidata -> tipo.name().equals(candidata.get(COL_CLAVE)))
                .findFirst().orElseThrow(() -> new IllegalStateException("Tipo sin fila en el catálogo: " + tipo));
            Object dia = fila.get(COL_DIA_LIMITE);
            return new ReglaAnulacion(dia == null ? null : new BigDecimal(dia.toString()).intValueExact(),
                Boolean.TRUE.equals(fila.get(COL_REQUIERE_ACEPTACION)),
                feriados.stream().map(feriado -> LocalDate.parse((String) feriado.get(COL_FECHA)))
                    .collect(Collectors.toSet()));
        }));
    }

    private Uni<List<Map<String, Object>>> listar(Catalogo catalogo, boolean soloVigentes) {
        return catalogos.listar(CatalogoDef.buscar(catalogo.nombre()).orElseThrow(), soloVigentes, null, null, 0,
            FILAS_MAXIMAS).map(pagina -> pagina.items());
    }
}
