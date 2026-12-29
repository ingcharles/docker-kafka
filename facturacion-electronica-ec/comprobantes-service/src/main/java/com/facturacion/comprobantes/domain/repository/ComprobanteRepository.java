package com.facturacion.comprobantes.domain.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.FiltroComprobantes;

public interface ComprobanteRepository {

    Uni<Comprobante> persist(Comprobante comprobante);

    Uni<Comprobante> update(Comprobante comprobante);

    Uni<Comprobante> findById(UUID id);

    Uni<Comprobante> findByClaveAcceso(String claveAcceso);

    /**
     * El comprobante de esa empresa con ese tipo y número, o {@code null}. Lo deja bloqueado hasta el final de la
     * transacción para que dos notas de crédito sobre el mismo documento no se comprueben a la vez.
     */
    Uni<Comprobante> buscarParaModificar(String ruc, TipoComprobante tipo, String establecimiento, String puntoEmision,
            String secuencial);

    /** Suma del importe de las notas de crédito vigentes (no falladas ni rechazadas) emitidas sobre un documento. */
    Uni<BigDecimal> sumarNotasCreditoVigentes(String ruc, String docModificadoTipo, String docModificadoNumero);

    /** Cantidad por ítem que ya devuelven al inventario las notas de crédito vigentes de ese documento. */
    Uni<Map<UUID, BigDecimal>> sumarCantidadesDevueltas(String ruc, String docModificadoTipo, String docModificadoNumero);

    Uni<ResultadoPagina<Comprobante>> findPaged(int page, int limit, FiltroComprobantes filtro, List<Orden> orden);

    /**
     * Devuelve el siguiente secuencial (empezando en 1) para esa combinación
     * ruc+tipo+establecimiento+puntoEmision, de forma atómica — el SRI
     * exige que sea consecutivo y sin huecos (Tabla 1, campo "N° del comprobante").
     */
    /**
     * Comprobantes de una empresa para volver a publicarlos a contabilidad (autorizados, notificados y anulados; sin guías de
     * remisión), por ids o, si no hay ids, por rango de fecha de emisión ({@code desde} incluida, {@code hasta} excluida).
     * Devuelve como máximo {@code limite} comprobantes, del más antiguo al más reciente.
     */
    Uni<List<Comprobante>> buscarParaRepublicar(String empresaRuc, List<UUID> ids, Instant desde, Instant hasta, int limite);

    Uni<Long> obtenerSiguienteSecuencial(String ruc, TipoComprobante tipo, String establecimiento, String puntoEmision);
}
