package com.facturacion.comprobantes.application.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Base64;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.json.SerializadorJson;
import com.facturacion.comprobantes.application.event.ComprobanteAnuladoEventMessage;
import com.facturacion.comprobantes.application.event.ComprobanteAutorizadoEventMessage;
import com.facturacion.comprobantes.application.event.ComprobanteCreadoEventMessage;
import com.facturacion.comprobantes.application.event.ItemCantidadEvento;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.port.EventoSaliente;
import com.facturacion.comprobantes.shared.constant.ConstantesMensajeria;

/**
 * Arma los eventos que este servicio deja en el outbox (el relay los publica en Kafka). Un solo lugar para el
 * contenido y la serialización de {@code ComprobanteCreado} y {@code ComprobanteAutorizado}, que antes estaban
 * repartidos dentro de {@code ComprobanteService}.
 */
@ApplicationScoped
public class EventosComprobante {

    private static final int DECIMALES_COSTO = 6;
    private static final Set<TipoComprobante> TIPOS_CON_INVENTARIO =
        EnumSet.of(TipoComprobante.FACTURA, TipoComprobante.NOTA_CREDITO, TipoComprobante.LIQUIDACION_COMPRA);

    private final ObjectMapper objectMapper;

    @Inject
    public EventosComprobante(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    /** {@code ComprobanteCreado}: lleva el XML generado, que viaja sin cambios hasta firma-electronica-service. */
    public EventoSaliente construirEventoCreado(Comprobante comprobante) {
        ComprobanteCreadoEventMessage mensaje = new ComprobanteCreadoEventMessage(
            UUID.randomUUID(),
            comprobante.getId(),
            ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_CREADO,
            comprobante.getEmpresaRuc(),
            comprobante.getClaveAcceso(),
            comprobante.getAmbiente().name(),
            comprobante.getXmlGenerado(),
            tieneCorreo(comprobante),
            comprobante.getTipoComprobante().name(),
            obtenerItemsDeInventario(comprobante),
            comprobante.getDocModificadoId(),
            Instant.now());
        return new EventoSaliente(comprobante.getId(), ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_CREADO,
            ConstantesMensajeria.COMPROBANTE_EVENTS_TOPIC, SerializadorJson.serializarAJson(objectMapper, mensaje));
    }

    /**
     * {@code ComprobanteAutorizado}: notificacion-service no puede llamar de vuelta a este servicio (cero REST
     * entre servicios) ni regenerar el RIDE por su cuenta, así que el RIDE ya generado viaja embebido.
     * Solo tiene sentido si el receptor dio un correo (ver {@link #tieneCorreo}).
     */
    public EventoSaliente construirEventoAutorizado(Comprobante comprobante) {
        ComprobanteAutorizadoEventMessage mensaje = new ComprobanteAutorizadoEventMessage(
            UUID.randomUUID(),
            comprobante.getId(),
            ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_AUTORIZADO,
            comprobante.getEmpresaRuc(),
            comprobante.getClaveAcceso(),
            comprobante.getTipoComprobante().name(),
            comprobante.getCompradorCorreo(),
            comprobante.getCompradorRazonSocial(),
            comprobante.getEmpresaRazonSocial(),
            comprobante.getEmpresaNombreComercial(),
            comprobante.getImporteTotal(),
            Base64.getEncoder().encodeToString(comprobante.getRidePdf()),
            comprobante.getXmlAutorizado(),
            Instant.now());
        return new EventoSaliente(comprobante.getId(), ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_AUTORIZADO,
            ConstantesMensajeria.COMPROBANTE_EVENTS_TOPIC, SerializadorJson.serializarAJson(objectMapper, mensaje));
    }

    /**
     * Líneas que mueven inventario: las que apuntan a un ítem (las de texto libre no tienen stock) y, en la nota de
     * crédito, solo las marcadas como devueltas.
     */
    private static List<ItemCantidadEvento> obtenerItemsDeInventario(Comprobante comprobante) {
        if (comprobante.getDetalles() == null) {
            return List.of();
        }
        boolean soloDevueltas = TipoComprobante.NOTA_CREDITO.equals(comprobante.getTipoComprobante());
        boolean esCompra = TipoComprobante.LIQUIDACION_COMPRA.equals(comprobante.getTipoComprobante());
        return comprobante.getDetalles().stream()
            .filter(detalle -> detalle.getItemId() != null && detalle.getCantidad() != null)
            .filter(detalle -> !soloDevueltas || detalle.isDevuelveInventario())
            .map(detalle -> new ItemCantidadEvento(detalle.getItemId(), detalle.getCantidad(),
                esCompra ? calcularCostoUnitario(detalle) : null))
            .toList();
    }

    private static BigDecimal calcularCostoUnitario(DetalleComprobante detalle) {
        return detalle.calcularPrecioTotalSinImpuesto()
            .divide(detalle.getCantidad(), DECIMALES_COSTO, RoundingMode.HALF_UP);
    }

    /** Factura, nota de crédito y liquidación de compra son los que mueven inventario. */
    public static boolean mueveInventario(Comprobante comprobante) {
        return TIPOS_CON_INVENTARIO.contains(comprobante.getTipoComprobante());
    }

    public EventoSaliente construirEventoAnuladoParaInventario(Comprobante comprobante) {
        ComprobanteAnuladoEventMessage mensaje = new ComprobanteAnuladoEventMessage(UUID.randomUUID(), comprobante.getId(),
            ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_ANULADO, comprobante.getEmpresaRuc(), comprobante.getClaveAcceso(),
            comprobante.getTipoComprobante().name(), Instant.now());
        return new EventoSaliente(comprobante.getId(), ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_ANULADO,
            ConstantesMensajeria.COMPROBANTE_EVENTS_TOPIC, SerializadorJson.serializarAJson(objectMapper, mensaje));
    }

    /** Sin correo del receptor no se publica ComprobanteAutorizado y por tanto nunca habrá notificación. */
    public static boolean tieneCorreo(Comprobante comprobante) {
        return comprobante.getCompradorCorreo() != null && !comprobante.getCompradorCorreo().isBlank();
    }
}
