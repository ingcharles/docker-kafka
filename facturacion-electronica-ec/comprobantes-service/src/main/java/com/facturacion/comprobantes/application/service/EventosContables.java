package com.facturacion.comprobantes.application.service;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.json.SerializadorJson;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.event.ComprobanteContableEventMessage;
import com.facturacion.comprobantes.application.event.ComprobanteContableEventMessage.Comprador;
import com.facturacion.comprobantes.application.event.ComprobanteContableEventMessage.DetalleContable;
import com.facturacion.comprobantes.application.event.ComprobanteContableEventMessage.DocumentoModificado;
import com.facturacion.comprobantes.application.event.ComprobanteContableEventMessage.DocumentoSustentoContable;
import com.facturacion.comprobantes.application.event.ComprobanteContableEventMessage.ImpuestoContable;
import com.facturacion.comprobantes.application.event.ComprobanteContableEventMessage.PagoContable;
import com.facturacion.comprobantes.application.event.ComprobanteContableEventMessage.RetencionContable;
import com.facturacion.comprobantes.application.event.ControlComprobantesEventMessage;
import com.facturacion.comprobantes.application.event.ControlComprobantesEventMessage.Totales;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.DocumentoSustento;
import com.facturacion.comprobantes.domain.model.vo.Impuesto;
import com.facturacion.comprobantes.domain.model.vo.ImpuestoDocSustento;
import com.facturacion.comprobantes.domain.model.vo.Pago;
import com.facturacion.comprobantes.domain.port.EventoSaliente;
import com.facturacion.comprobantes.shared.constant.ConstantesMensajeria;

/**
 * Arma los eventos fiscales que consume contabilidad-service ({@code facturacion.comprobante.contable.eventos.v1}): la foto
 * completa del comprobante cuando el SRI lo autoriza o cuando se anula, y los totales de control diarios. Son independientes
 * del correo: salen en la misma transacción que el cambio de estado, haya o no correo del receptor. La guía de remisión no
 * tiene efecto contable y no se publica.
 */
@ApplicationScoped
public class EventosContables {

    private final ObjectMapper objectMapper;

    @Inject
    public EventosContables(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    /** Solo lo que tiene efecto contable: todo menos la guía de remisión. */
    public static boolean esContable(Comprobante comprobante) {
        return !TipoComprobante.GUIA_REMISION.equals(comprobante.getTipoComprobante());
    }

    /** {@code ComprobanteContabilizable}: el SRI autorizó el comprobante. */
    public EventoSaliente construirEventoContabilizable(Comprobante comprobante) {
        return empaquetar(comprobante, construirMensaje(comprobante, ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_CONTABILIZABLE,
            ConstantesMensajeria.VERSION_EVENTO_CONTABILIZABLE, null, null));
    }

    /** {@code ComprobanteAnulado}: mismo cuerpo que el contabilizable (version 2) más el motivo y la fecha de anulación. */
    public EventoSaliente construirEventoAnulado(Comprobante comprobante) {
        return empaquetar(comprobante, construirMensaje(comprobante, ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_ANULADO,
            ConstantesMensajeria.VERSION_EVENTO_ANULADO, comprobante.getMotivoAnulacion(), comprobante.getAnuladoEn()));
    }

    /**
     * {@code ControlComprobantes} de un grupo {@code (fecha, tipo, ambiente)}. La clave del outbox es un UUID estable por
     * empresa, de modo que todos los controles de una empresa caen en la misma partición (la clave lógica es el RUC).
     */
    public EventoSaliente construirEventoControl(String empresaRuc, LocalDate fechaEmision, String tipoComprobante,
            String ambiente, Totales emitidos, Totales anulados) {
        ControlComprobantesEventMessage mensaje = new ControlComprobantesEventMessage(
            ConstantesMensajeria.SCHEMA_VERSION_CONTABLE, UUID.randomUUID(),
            ConstantesMensajeria.EVENT_TYPE_CONTROL_COMPROBANTES, Instant.now(), empresaRuc, fechaEmision, tipoComprobante,
            ambiente, emitidos, anulados);
        return new EventoSaliente(UUID.nameUUIDFromBytes(empresaRuc.getBytes(StandardCharsets.UTF_8)),
            ConstantesMensajeria.EVENT_TYPE_CONTROL_COMPROBANTES, ConstantesMensajeria.COMPROBANTE_CONTABLE_EVENTS_TOPIC,
            SerializadorJson.serializarAJson(objectMapper, mensaje));
    }

    private EventoSaliente empaquetar(Comprobante comprobante, ComprobanteContableEventMessage mensaje) {
        return new EventoSaliente(comprobante.getId(), mensaje.eventType(),
            ConstantesMensajeria.COMPROBANTE_CONTABLE_EVENTS_TOPIC, SerializadorJson.serializarAJson(objectMapper, mensaje));
    }

    ComprobanteContableEventMessage construirMensaje(Comprobante comprobante, String eventType, int version,
            String motivoAnulacion, Instant anuladoEn) {
        TipoComprobante tipo = comprobante.getTipoComprobante();
        return new ComprobanteContableEventMessage(
            ConstantesMensajeria.SCHEMA_VERSION_CONTABLE,
            UUID.randomUUID(),
            eventType,
            version,
            Instant.now(),
            comprobante.getEmpresaRuc(),
            comprobante.getId(),
            tipo.name(),
            tipo.codigo(),
            comprobante.getEstablecimiento(),
            comprobante.getPuntoEmision(),
            comprobante.getSecuencial(),
            comprobante.getClaveAcceso(),
            comprobante.getNumeroAutorizacion(),
            comprobante.getAmbiente().name(),
            FechasSri.convertirAFecha(comprobante.getFechaEmision()),
            comprobante.getFechaAutorizacion(),
            comprobante.getMoneda(),
            new Comprador(comprobante.getCompradorTipoIdentificacion(), comprobante.getCompradorIdentificacion(),
                comprobante.getCompradorRazonSocial()),
            comprobante.getSubtotalSinImpuestos(),
            comprobante.getTotalDescuento(),
            comprobante.getImporteTotal(),
            resumirImpuestos(comprobante),
            convertirPagos(comprobante.getPagos()),
            convertirDocumentoModificado(comprobante),
            comprobante.getMotivo(),
            convertirDocumentosSustento(comprobante.getDocumentosSustento()),
            convertirDetalles(comprobante.getDetalles()),
            motivoAnulacion,
            anuladoEn);
    }

    /** Suma base y valor de los impuestos de las líneas por {@code (codigo, codigoPorcentaje, tarifa)}; las retenciones no entran. */
    static List<ImpuestoContable> resumirImpuestos(Comprobante comprobante) {
        Map<List<String>, ImpuestoContable> resumen = new LinkedHashMap<>();
        if (comprobante.getDetalles() != null) {
            for (DetalleComprobante detalle : comprobante.getDetalles()) {
                for (Impuesto impuesto : obtenerListaSegura(detalle.getImpuestos())) {
                    if (impuesto.codigoRetencion() == null) {
                        resumen.merge(Arrays.asList(impuesto.codigo(), impuesto.codigoPorcentaje(), obtenerClaveTarifa(impuesto)),
                            convertirImpuesto(impuesto), EventosContables::sumarImpuestos);
                    }
                }
            }
        }
        return new ArrayList<>(resumen.values());
    }

    private static ImpuestoContable sumarImpuestos(ImpuestoContable uno, ImpuestoContable otro) {
        return new ImpuestoContable(uno.codigo(), uno.codigoPorcentaje(), uno.tarifa(),
            sumar(uno.baseImponible(), otro.baseImponible()), sumar(uno.valor(), otro.valor()));
    }

    private static BigDecimal sumar(BigDecimal uno, BigDecimal otro) {
        return (uno == null ? BigDecimal.ZERO : uno).add(otro == null ? BigDecimal.ZERO : otro);
    }

    private static String obtenerClaveTarifa(Impuesto impuesto) {
        return impuesto.tarifa() == null ? "" : impuesto.tarifa().stripTrailingZeros().toPlainString();
    }

    private static ImpuestoContable convertirImpuesto(Impuesto impuesto) {
        return new ImpuestoContable(impuesto.codigo(), impuesto.codigoPorcentaje(), impuesto.tarifa(),
            impuesto.baseImponible(), impuesto.valor());
    }

    private static List<PagoContable> convertirPagos(List<Pago> pagos) {
        return obtenerListaSegura(pagos).stream()
            .map(pago -> new PagoContable(pago.formaPago(), pago.total(), pago.plazo(), pago.unidadTiempo())).toList();
    }

    private static DocumentoModificado convertirDocumentoModificado(Comprobante comprobante) {
        if (comprobante.getDocModificadoTipo() == null) {
            return null;
        }
        return new DocumentoModificado(comprobante.getDocModificadoTipo(), comprobante.getDocModificadoNumero(),
            comprobante.getDocModificadoFecha() == null ? null : FechasSri.convertirAFecha(comprobante.getDocModificadoFecha()));
    }

    private static List<DocumentoSustentoContable> convertirDocumentosSustento(List<DocumentoSustento> documentos) {
        return obtenerListaSegura(documentos).stream().map(documento -> new DocumentoSustentoContable(documento.docSustentoCodigo(),
            documento.docSustentoNumero(), documento.docSustentoFecha(), documento.totalSinImpuestos(),
            documento.importeTotal(), convertirImpuestosDeSustento(documento.impuestos()),
            convertirRetenciones(documento.retenciones()), convertirPagos(documento.pagos()))).toList();
    }

    private static List<ImpuestoContable> convertirImpuestosDeSustento(List<ImpuestoDocSustento> impuestos) {
        return obtenerListaSegura(impuestos).stream().map(impuesto -> new ImpuestoContable(impuesto.codigo(),
            impuesto.codigoPorcentaje(), impuesto.tarifa(), impuesto.baseImponible(), impuesto.valor())).toList();
    }

    private static List<RetencionContable> convertirRetenciones(List<Impuesto> retenciones) {
        return obtenerListaSegura(retenciones).stream().map(retencion -> new RetencionContable(retencion.codigo(),
            retencion.codigoRetencion(), retencion.tarifa(), retencion.baseImponible(), retencion.valor())).toList();
    }

    private static List<DetalleContable> convertirDetalles(List<DetalleComprobante> detalles) {
        return obtenerListaSegura(detalles).stream().map(detalle -> new DetalleContable(detalle.getItemId(),
            detalle.getCodigoPrincipal(), detalle.getCantidad(), detalle.getPrecioUnitario(), detalle.getDescuento(),
            obtenerListaSegura(detalle.getImpuestos()).stream().map(EventosContables::convertirImpuesto).toList())).toList();
    }

    private static <T> List<T> obtenerListaSegura(List<T> lista) {
        return lista == null ? List.of() : lista;
    }
}
