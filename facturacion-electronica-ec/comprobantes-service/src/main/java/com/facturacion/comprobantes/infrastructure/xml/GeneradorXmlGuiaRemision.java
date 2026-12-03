package com.facturacion.comprobantes.infrastructure.xml;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;

import org.w3c.dom.Document;
import org.w3c.dom.Element;

import com.facturacion.commons.exception.ErrorInternoException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DestinatarioGuiaRemision;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.service.GeneradorXmlComprobante;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Genera el XML de Guía de Remisión conforme a la ficha técnica del SRI
 * (versión 1.1.0, la última disponible — ver {@code xsd/GuiaRemision_V1.1.0.xsd}).
 * No es una venta (no lleva comprador ni valores
 * monetarios) — traslada bienes de un punto a otro, con uno o más
 * destinatarios, cada uno con su propia lista de ítems trasladados (ver
 * {@link DetalleComprobante#getDestinatarioId()}).
 */
@ApplicationScoped
public class GeneradorXmlGuiaRemision implements GeneradorXmlComprobante {

    private static final String VERSION_XSD = "1.1.0";

    @Override
    public boolean esTipoSoportado(TipoComprobante tipo) {
        return TipoComprobante.GUIA_REMISION.equals(tipo);
    }

    @Override
    public String generar(Comprobante comprobante) {
        try {
            Document documento = XmlComprobanteUtil.crearDocumento();

            Element raiz = documento.createElement("guiaRemision");
            raiz.setAttribute("id", "comprobante");
            raiz.setAttribute("version", VERSION_XSD);
            documento.appendChild(raiz);

            raiz.appendChild(construirInfoTributaria(documento, comprobante));
            raiz.appendChild(construirInfoGuiaRemision(documento, comprobante));
            raiz.appendChild(construirDestinatarios(documento, comprobante));
            Element infoAdicional = XmlComprobanteUtil.construirInfoAdicional(documento, comprobante);
            if (infoAdicional != null) {
                raiz.appendChild(infoAdicional);
            }

            return XmlComprobanteUtil.serializar(documento);
        } catch (Exception excepcion) {
            throw new ErrorInternoException(excepcion, CodigoError.XML_NO_GENERADO, comprobante.getTipoComprobante().nombre(), comprobante.getId());
        }
    }

    private Element construirInfoTributaria(Document documento, Comprobante comprobante) {
        Element info = documento.createElement("infoTributaria");
        XmlComprobanteUtil.agregarTexto(documento, info, "ambiente", comprobante.getAmbiente().codigo());
        XmlComprobanteUtil.agregarTexto(documento, info, "tipoEmision", "1");
        XmlComprobanteUtil.agregarTexto(documento, info, "razonSocial", comprobante.getEmpresaRazonSocial());
        if (comprobante.getEmpresaNombreComercial() != null && !comprobante.getEmpresaNombreComercial().isBlank()) {
            XmlComprobanteUtil.agregarTexto(documento, info, "nombreComercial", comprobante.getEmpresaNombreComercial());
        }
        XmlComprobanteUtil.agregarTexto(documento, info, "ruc", comprobante.getEmpresaRuc());
        XmlComprobanteUtil.agregarTexto(documento, info, "claveAcceso", comprobante.getClaveAcceso());
        XmlComprobanteUtil.agregarTexto(documento, info, "codDoc", TipoComprobante.GUIA_REMISION.codigo());
        XmlComprobanteUtil.agregarTexto(documento, info, "estab", comprobante.getEstablecimiento());
        XmlComprobanteUtil.agregarTexto(documento, info, "ptoEmi", comprobante.getPuntoEmision());
        XmlComprobanteUtil.agregarTexto(documento, info, "secuencial", comprobante.getSecuencial());
        XmlComprobanteUtil.agregarTexto(documento, info, "dirMatriz", comprobante.getEmpresaDireccionMatriz());
        XmlComprobanteUtil.agregarAgenteYRegimen(documento, info, comprobante);
        return info;
    }

    private Element construirInfoGuiaRemision(Document documento, Comprobante comprobante) {
        Element info = documento.createElement("infoGuiaRemision");
        XmlComprobanteUtil.agregarTexto(documento, info, "dirEstablecimiento", XmlComprobanteUtil.obtenerDireccionEstablecimiento(comprobante));
        XmlComprobanteUtil.agregarTexto(documento, info, "dirPartida", comprobante.getDirPartida());
        XmlComprobanteUtil.agregarTexto(documento, info, "razonSocialTransportista", comprobante.getTransportistaRazonSocial());
        XmlComprobanteUtil.agregarTexto(documento, info, "tipoIdentificacionTransportista", comprobante.getTransportistaTipoIdentificacion());
        XmlComprobanteUtil.agregarTexto(documento, info, "rucTransportista", comprobante.getTransportistaRuc());
        XmlComprobanteUtil.agregarTexto(documento, info, "obligadoContabilidad", comprobante.isEmpresaObligadoContabilidad() ? "SI" : "NO");
        if (comprobante.isEmpresaContribuyenteEspecial() && comprobante.getEmpresaNumeroContribuyenteEspecial() != null) {
            XmlComprobanteUtil.agregarTexto(documento, info, "contribuyenteEspecial", comprobante.getEmpresaNumeroContribuyenteEspecial());
        }
        XmlComprobanteUtil.agregarTexto(documento, info, "fechaIniTransporte",
            FechasSri.formatearFecha(comprobante.getFechaIniTransporte()));
        XmlComprobanteUtil.agregarTexto(documento, info, "fechaFinTransporte",
            FechasSri.formatearFecha(comprobante.getFechaFinTransporte()));
        // Obligatorio siempre en Guía de Remisión (confirmado con un
        // rechazo real de Recepción) — a diferencia de Factura, donde solo
        // es obligatorio para empresas que venden combustibles.
        XmlComprobanteUtil.agregarTexto(documento, info, "placa", comprobante.getPlaca());
        return info;
    }

    private Element construirDestinatarios(Document documento, Comprobante comprobante) {
        Map<UUID, List<DetalleComprobante>> detallesPorDestinatario = comprobante.getDetalles().stream()
            .collect(Collectors.groupingBy(DetalleComprobante::getDestinatarioId));

        Element destinatarios = documento.createElement("destinatarios");
        for (DestinatarioGuiaRemision destino : comprobante.getDestinatarios()) {
            Element destinatario = documento.createElement("destinatario");
            XmlComprobanteUtil.agregarTexto(documento, destinatario, "identificacionDestinatario", destino.getIdentificacion());
            XmlComprobanteUtil.agregarTexto(documento, destinatario, "razonSocialDestinatario", destino.getRazonSocial());
            XmlComprobanteUtil.agregarTexto(documento, destinatario, "dirDestinatario", destino.getDireccion());
            XmlComprobanteUtil.agregarTexto(documento, destinatario, "motivoTraslado", destino.getMotivoTraslado());
            if (destino.getDocAduaneroUnico() != null && !destino.getDocAduaneroUnico().isBlank()) {
                XmlComprobanteUtil.agregarTexto(documento, destinatario, "docAduaneroUnico", destino.getDocAduaneroUnico());
            }
            if (destino.getCodEstabDestino() != null && !destino.getCodEstabDestino().isBlank()) {
                XmlComprobanteUtil.agregarTexto(documento, destinatario, "codEstabDestino", destino.getCodEstabDestino());
            }
            if (destino.getRuta() != null && !destino.getRuta().isBlank()) {
                XmlComprobanteUtil.agregarTexto(documento, destinatario, "ruta", destino.getRuta());
            }
            if (destino.getCodDocSustento() != null && !destino.getCodDocSustento().isBlank()) {
                XmlComprobanteUtil.agregarTexto(documento, destinatario, "codDocSustento", destino.getCodDocSustento());
            }
            if (destino.getNumDocSustento() != null && !destino.getNumDocSustento().isBlank()) {
                XmlComprobanteUtil.agregarTexto(documento, destinatario, "numDocSustento", destino.getNumDocSustento());
            }
            if (destino.getNumAutDocSustento() != null && !destino.getNumAutDocSustento().isBlank()) {
                XmlComprobanteUtil.agregarTexto(documento, destinatario, "numAutDocSustento", destino.getNumAutDocSustento());
            }
            if (destino.getFechaEmisionDocSustento() != null) {
                XmlComprobanteUtil.agregarTexto(documento, destinatario, "fechaEmisionDocSustento",
                    FechasSri.formatearFecha(destino.getFechaEmisionDocSustento()));
            }

            Element detalles = documento.createElement("detalles");
            for (DetalleComprobante detalleComprobante : detallesPorDestinatario.getOrDefault(destino.getId(), List.of())) {
                Element detalle = documento.createElement("detalle");
                XmlComprobanteUtil.agregarTexto(documento, detalle, "codigoInterno", detalleComprobante.getCodigoPrincipal());
                XmlComprobanteUtil.agregarTexto(documento, detalle, "descripcion", detalleComprobante.getDescripcion());
                XmlComprobanteUtil.agregarTexto(documento, detalle, "cantidad", detalleComprobante.getCantidad().toPlainString());
                detalles.appendChild(detalle);
            }
            destinatario.appendChild(detalles);

            destinatarios.appendChild(destinatario);
        }
        return destinatarios;
    }
}
