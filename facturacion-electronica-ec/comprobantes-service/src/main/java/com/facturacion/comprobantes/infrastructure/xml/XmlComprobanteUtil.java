package com.facturacion.comprobantes.infrastructure.xml;

import java.io.ByteArrayOutputStream;
import java.io.StringWriter;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.OutputKeys;
import javax.xml.transform.Transformer;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;

import org.w3c.dom.Document;
import org.w3c.dom.Element;

import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.vo.CampoAdicional;
import com.facturacion.comprobantes.domain.model.vo.Impuesto;
import com.facturacion.comprobantes.domain.model.vo.Pago;

/**
 * Construcción de DOM y serialización compartidas entre los 6 generadores
 * de XML — cada uno arma su propio árbol de etiquetas (la estructura difiere
 * bastante entre tipos, ver ficha_tecnica_233.txt), pero todos pasan por el
 * mismo {@link DocumentBuilder}/{@link Transformer} y las mismas
 * convenciones de formato numérico/fecha.
 */
final class XmlComprobanteUtil {

    private XmlComprobanteUtil() {
    }

    static Document crearDocumento() throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        DocumentBuilder builder = factory.newDocumentBuilder();
        return builder.newDocument();
    }

    static String serializar(Document documento) throws Exception {
        Transformer transformer = TransformerFactory.newInstance().newTransformer();
        transformer.setOutputProperty(OutputKeys.ENCODING, "UTF-8");
        transformer.setOutputProperty(OutputKeys.OMIT_XML_DECLARATION, "no");
        StringWriter writer = new StringWriter();
        transformer.transform(new DOMSource(documento), new StreamResult(writer));
        ByteArrayOutputStream flujoDeSalida = new ByteArrayOutputStream();
        flujoDeSalida.write(writer.toString().getBytes(StandardCharsets.UTF_8));
        return flujoDeSalida.toString(StandardCharsets.UTF_8);
    }

    static void agregarTexto(Document documento, Element padre, String etiqueta, String valor) {
        Element elemento = documento.createElement(etiqueta);
        elemento.setTextContent(valor);
        padre.appendChild(elemento);
    }

    static String formatearMonto(BigDecimal monto) {
        return monto.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    /** dirEstablecimiento es obligatorio en NC/ND/Retención pero este servicio no rastrea establecimientos aparte — se usa la matriz como valor por defecto. */
    static String obtenerDireccionEstablecimiento(Comprobante comprobante) {
        return comprobante.getDireccionEstablecimiento() != null && !comprobante.getDireccionEstablecimiento().isBlank()
            ? comprobante.getDireccionEstablecimiento()
            : comprobante.getEmpresaDireccionMatriz();
    }

    /** {@code <detalle>} completo (código, descripción, cantidad, precio, descuento, impuestos) — Factura/Nota de Crédito/Liquidación de Compra comparten esta forma. */
    static Element construirDetalle(Document documento, DetalleComprobante detalleComprobante) {
        Element detalle = documento.createElement("detalle");
        agregarTexto(documento, detalle, "codigoPrincipal", detalleComprobante.getCodigoPrincipal());
        if (detalleComprobante.getCodigoAuxiliar() != null && !detalleComprobante.getCodigoAuxiliar().isBlank()) {
            agregarTexto(documento, detalle, "codigoAuxiliar", detalleComprobante.getCodigoAuxiliar());
        }
        agregarTexto(documento, detalle, "descripcion", detalleComprobante.getDescripcion());
        agregarTexto(documento, detalle, "cantidad", detalleComprobante.getCantidad().toPlainString());
        agregarTexto(documento, detalle, "precioUnitario", formatearMonto(detalleComprobante.getPrecioUnitario()));
        if (detalleComprobante.getPrecioSinSubsidio() != null) {
            agregarTexto(documento, detalle, "precioSinSubsidio", formatearMonto(detalleComprobante.getPrecioSinSubsidio()));
        }
        agregarTexto(documento, detalle, "descuento", formatearMonto(detalleComprobante.getDescuento() == null ? BigDecimal.ZERO : detalleComprobante.getDescuento()));
        agregarTexto(documento, detalle, "precioTotalSinImpuesto", formatearMonto(detalleComprobante.calcularPrecioTotalSinImpuesto()));
        if (detalleComprobante.getDetallesAdicionales() != null && !detalleComprobante.getDetallesAdicionales().isEmpty()) {
            Element adicionales = documento.createElement("detallesAdicionales");
            for (CampoAdicional adicional : detalleComprobante.getDetallesAdicionales()) {
                Element detAdicional = documento.createElement("detAdicional");
                detAdicional.setAttribute("nombre", adicional.nombre());
                detAdicional.setAttribute("valor", adicional.valor());
                adicionales.appendChild(detAdicional);
            }
            detalle.appendChild(adicionales);
        }

        Element impuestos = documento.createElement("impuestos");
        for (Impuesto impuestoDeLinea : detalleComprobante.getImpuestos()) {
            Element impuesto = documento.createElement("impuesto");
            agregarTexto(documento, impuesto, "codigo", impuestoDeLinea.codigo());
            agregarTexto(documento, impuesto, "codigoPorcentaje", impuestoDeLinea.codigoPorcentaje());
            agregarTexto(documento, impuesto, "tarifa", impuestoDeLinea.tarifa().toPlainString());
            agregarTexto(documento, impuesto, "baseImponible", formatearMonto(impuestoDeLinea.baseImponible()));
            agregarTexto(documento, impuesto, "valor", formatearMonto(impuestoDeLinea.valor()));
            impuestos.appendChild(impuesto);
        }
        detalle.appendChild(impuestos);
        return detalle;
    }

    /** Agrupa los impuestos de todas las líneas de detalle por código+código de porcentaje — para el {@code <totalConImpuestos>}/{@code <impuestos>} de encabezado. */
    static Map<String, List<Impuesto>> agruparImpuestos(Comprobante comprobante) {
        return comprobante.getDetalles().stream()
            .flatMap(detalleComprobante -> detalleComprobante.getImpuestos().stream())
            .collect(Collectors.groupingBy(impuestoDeLinea -> impuestoDeLinea.codigo() + "|" + impuestoDeLinea.codigoPorcentaje()));
    }

    /**
     * {@code <agenteRetencion>} (Anexo 21: número de resolución sin ceros a la izquierda) y {@code <contribuyenteRimpe>}
     * (Anexo 22: leyenda del régimen), en ese orden y al final de {@code <infoTributaria>}. Solo se escriben los que
     * aplican a la empresa.
     */
    static void agregarAgenteYRegimen(Document documento, Element info, Comprobante comprobante) {
        if (comprobante.getEmpresaAgenteRetencion() != null && !comprobante.getEmpresaAgenteRetencion().isBlank()) {
            agregarTexto(documento, info, "agenteRetencion", comprobante.getEmpresaAgenteRetencion());
        }
        if (comprobante.getEmpresaRegimenRimpe() != null) {
            agregarTexto(documento, info, "contribuyenteRimpe", comprobante.getEmpresaRegimenRimpe().leyenda());
        }
    }

    /**
     * {@code <infoAdicional>} completo: el campo "Gran Contribuyente" (Anexo
     * 24: nombre "Gran Contribuyente" y, como valor, el número de resolución; solo si la empresa es Gran Contribuyente), luego "RUC Proveedor"
     * (Anexo 26, Res. NAC-DGERCGC26-00000027 — solo cuando la empresa
     * configuró {@code sri.proveedor.ruc} en {@code configuracion_empresa},
     * ver {@code ComprobanteService.emitir}) — ambos calculados por el
     * sistema, no algo que el llamador mande — seguidos de cada
     * {@code campoAdicional} que haya venido en el request. Devuelve
     * {@code null} si no hay nada que agregar (el tag completo es opcional
     * en el XSD del SRI).
     */
    static Element construirInfoAdicional(Document documento, Comprobante comprobante) {
        boolean hayGranContribuyente = comprobante.isEmpresaEsGranContribuyente()
            && comprobante.getEmpresaNumeroResolucionGranContribuyente() != null
            && !comprobante.getEmpresaNumeroResolucionGranContribuyente().isBlank();
        boolean hayProveedorRuc = comprobante.getProveedorRuc() != null && !comprobante.getProveedorRuc().isBlank();
        boolean hayCamposAdicionales = comprobante.getCamposAdicionales() != null && !comprobante.getCamposAdicionales().isEmpty();
        if (!hayGranContribuyente && !hayProveedorRuc && !hayCamposAdicionales) {
            return null;
        }
        Element infoAdicional = documento.createElement("infoAdicional");
        if (hayGranContribuyente) {
            Element campo = documento.createElement("campoAdicional");
            campo.setAttribute("nombre", "Gran Contribuyente");
            campo.setTextContent(comprobante.getEmpresaNumeroResolucionGranContribuyente());
            infoAdicional.appendChild(campo);
        }
        if (hayProveedorRuc) {
            Element campo = documento.createElement("campoAdicional");
            campo.setAttribute("nombre", "RUC Proveedor");
            campo.setTextContent(comprobante.getProveedorRuc());
            infoAdicional.appendChild(campo);
        }
        if (hayCamposAdicionales) {
            for (CampoAdicional campoAdicional : comprobante.getCamposAdicionales()) {
                Element campo = documento.createElement("campoAdicional");
                campo.setAttribute("nombre", campoAdicional.nombre());
                campo.setTextContent(campoAdicional.valor());
                infoAdicional.appendChild(campo);
            }
        }
        return infoAdicional;
    }

    /** {@code <pagos>} — solo Factura, Nota de Débito y Liquidación de Compra lo llevan (ver {@code Pago}). */
    static Element construirPagos(Document documento, List<Pago> pagos) {
        Element pagosEl = documento.createElement("pagos");
        for (Pago pago : pagos) {
            Element pagoEl = documento.createElement("pago");
            agregarTexto(documento, pagoEl, "formaPago", pago.formaPago());
            agregarTexto(documento, pagoEl, "total", formatearMonto(pago.total()));
            if (pago.plazo() != null && !pago.plazo().isBlank()) {
                agregarTexto(documento, pagoEl, "plazo", pago.plazo());
            }
            if (pago.unidadTiempo() != null && !pago.unidadTiempo().isBlank()) {
                agregarTexto(documento, pagoEl, "unidadTiempo", pago.unidadTiempo());
            }
            pagosEl.appendChild(pagoEl);
        }
        return pagosEl;
    }
}
