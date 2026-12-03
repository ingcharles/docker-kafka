package com.facturacion.comprobantes.infrastructure.xml;

import java.math.BigDecimal;

import jakarta.enterprise.context.ApplicationScoped;

import org.w3c.dom.Document;
import org.w3c.dom.Element;

import com.facturacion.commons.exception.ErrorInternoException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.Impuesto;
import com.facturacion.comprobantes.domain.service.GeneradorXmlComprobante;
import com.facturacion.comprobantes.shared.error.CodigoError;

/** Genera el XML de Nota de Crédito conforme al Anexo de la ficha técnica del SRI (versión 1.1.0, la última disponible — ver {@code xsd/NotaCredito_V1.1.0.xsd}). */
@ApplicationScoped
public class GeneradorXmlNotaCredito implements GeneradorXmlComprobante {

    private static final String VERSION_XSD = "1.1.0";

    @Override
    public boolean esTipoSoportado(TipoComprobante tipo) {
        return TipoComprobante.NOTA_CREDITO.equals(tipo);
    }

    @Override
    public String generar(Comprobante comprobante) {
        try {
            Document documento = XmlComprobanteUtil.crearDocumento();

            Element raiz = documento.createElement("notaCredito");
            raiz.setAttribute("id", "comprobante");
            raiz.setAttribute("version", VERSION_XSD);
            documento.appendChild(raiz);

            raiz.appendChild(construirInfoTributaria(documento, comprobante));
            raiz.appendChild(construirInfoNotaCredito(documento, comprobante));
            raiz.appendChild(construirDetalles(documento, comprobante));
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
        XmlComprobanteUtil.agregarTexto(documento, info, "codDoc", TipoComprobante.NOTA_CREDITO.codigo());
        XmlComprobanteUtil.agregarTexto(documento, info, "estab", comprobante.getEstablecimiento());
        XmlComprobanteUtil.agregarTexto(documento, info, "ptoEmi", comprobante.getPuntoEmision());
        XmlComprobanteUtil.agregarTexto(documento, info, "secuencial", comprobante.getSecuencial());
        XmlComprobanteUtil.agregarTexto(documento, info, "dirMatriz", comprobante.getEmpresaDireccionMatriz());
        XmlComprobanteUtil.agregarAgenteYRegimen(documento, info, comprobante);
        return info;
    }

    private Element construirInfoNotaCredito(Document documento, Comprobante comprobante) {
        Element info = documento.createElement("infoNotaCredito");
        XmlComprobanteUtil.agregarTexto(documento, info, "fechaEmision",
            FechasSri.formatearFecha(comprobante.getFechaEmision()));
        XmlComprobanteUtil.agregarTexto(documento, info, "dirEstablecimiento",
            XmlComprobanteUtil.obtenerDireccionEstablecimiento(comprobante));
        XmlComprobanteUtil.agregarTexto(documento, info, "tipoIdentificacionComprador", comprobante.getCompradorTipoIdentificacion());
        XmlComprobanteUtil.agregarTexto(documento, info, "razonSocialComprador", comprobante.getCompradorRazonSocial());
        XmlComprobanteUtil.agregarTexto(documento, info, "identificacionComprador", comprobante.getCompradorIdentificacion());
        if (comprobante.isEmpresaContribuyenteEspecial() && comprobante.getEmpresaNumeroContribuyenteEspecial() != null) {
            XmlComprobanteUtil.agregarTexto(documento, info, "contribuyenteEspecial", comprobante.getEmpresaNumeroContribuyenteEspecial());
        }
        XmlComprobanteUtil.agregarTexto(documento, info, "obligadoContabilidad", comprobante.isEmpresaObligadoContabilidad() ? "SI" : "NO");
        XmlComprobanteUtil.agregarTexto(documento, info, "codDocModificado", comprobante.getDocModificadoTipo());
        XmlComprobanteUtil.agregarTexto(documento, info, "numDocModificado", comprobante.getDocModificadoNumero());
        XmlComprobanteUtil.agregarTexto(documento, info, "fechaEmisionDocSustento",
            FechasSri.formatearFecha(comprobante.getDocModificadoFecha()));
        XmlComprobanteUtil.agregarTexto(documento, info, "totalSinImpuestos", XmlComprobanteUtil.formatearMonto(comprobante.getSubtotalSinImpuestos()));
        XmlComprobanteUtil.agregarTexto(documento, info, "valorModificacion", XmlComprobanteUtil.formatearMonto(comprobante.getImporteTotal()));
        XmlComprobanteUtil.agregarTexto(documento, info, "moneda", comprobante.getMoneda());
        info.appendChild(construirTotalConImpuestos(documento, comprobante));
        // Último hijo obligatorio de infoNotaCredito según el XSD real del
        // SRI (confirmado con un rechazo real de Recepción — no aparecía
        // claro como obligatorio en la ficha técnica en texto).
        XmlComprobanteUtil.agregarTexto(documento, info, "motivo", comprobante.getMotivo());
        return info;
    }

    private Element construirTotalConImpuestos(Document documento, Comprobante comprobante) {
        Element totalConImpuestos = documento.createElement("totalConImpuestos");
        for (var grupo : XmlComprobanteUtil.agruparImpuestos(comprobante).values()) {
            Impuesto primero = grupo.get(0);
            BigDecimal baseImponible = grupo.stream().map(Impuesto::baseImponible)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal valor = grupo.stream().map(Impuesto::valor).reduce(BigDecimal.ZERO, BigDecimal::add);

            Element totalImpuesto = documento.createElement("totalImpuesto");
            XmlComprobanteUtil.agregarTexto(documento, totalImpuesto, "codigo", primero.codigo());
            XmlComprobanteUtil.agregarTexto(documento, totalImpuesto, "codigoPorcentaje", primero.codigoPorcentaje());
            XmlComprobanteUtil.agregarTexto(documento, totalImpuesto, "baseImponible", XmlComprobanteUtil.formatearMonto(baseImponible));
            XmlComprobanteUtil.agregarTexto(documento, totalImpuesto, "valor", XmlComprobanteUtil.formatearMonto(valor));
            totalConImpuestos.appendChild(totalImpuesto);
        }
        return totalConImpuestos;
    }

    /**
     * A diferencia de Factura/Liquidación de Compra, el XSD real de Nota de
     * Crédito nombra el código del ítem {@code codigoInterno}/{@code codigoAdicional}
     * (como Guía de Remisión), no {@code codigoPrincipal}/{@code codigoAuxiliar}
     * — confirmado con un rechazo real de Recepción
     * ("Invalid content was found starting with element 'codigoPrincipal'.
     * One of '{codigoInterno, codigoAdicional, descripcion}' is expected"),
     * así que no puede reusar {@code XmlComprobanteUtil.construirDetalle}.
     */
    private Element construirDetalles(Document documento, Comprobante comprobante) {
        Element detalles = documento.createElement("detalles");
        for (DetalleComprobante detalleComprobante : comprobante.getDetalles()) {
            Element detalle = documento.createElement("detalle");
            XmlComprobanteUtil.agregarTexto(documento, detalle, "codigoInterno", detalleComprobante.getCodigoPrincipal());
            if (detalleComprobante.getCodigoAuxiliar() != null && !detalleComprobante.getCodigoAuxiliar().isBlank()) {
                XmlComprobanteUtil.agregarTexto(documento, detalle, "codigoAdicional", detalleComprobante.getCodigoAuxiliar());
            }
            XmlComprobanteUtil.agregarTexto(documento, detalle, "descripcion", detalleComprobante.getDescripcion());
            XmlComprobanteUtil.agregarTexto(documento, detalle, "cantidad", detalleComprobante.getCantidad().toPlainString());
            XmlComprobanteUtil.agregarTexto(documento, detalle, "precioUnitario", XmlComprobanteUtil.formatearMonto(detalleComprobante.getPrecioUnitario()));
            XmlComprobanteUtil.agregarTexto(documento, detalle, "descuento",
                XmlComprobanteUtil.formatearMonto(detalleComprobante.getDescuento() == null ? BigDecimal.ZERO : detalleComprobante.getDescuento()));
            XmlComprobanteUtil.agregarTexto(documento, detalle, "precioTotalSinImpuesto",
                XmlComprobanteUtil.formatearMonto(detalleComprobante.calcularPrecioTotalSinImpuesto()));

            Element impuestos = documento.createElement("impuestos");
            for (Impuesto impuestoDeLinea : detalleComprobante.getImpuestos()) {
                Element impuesto = documento.createElement("impuesto");
                XmlComprobanteUtil.agregarTexto(documento, impuesto, "codigo", impuestoDeLinea.codigo());
                XmlComprobanteUtil.agregarTexto(documento, impuesto, "codigoPorcentaje", impuestoDeLinea.codigoPorcentaje());
                XmlComprobanteUtil.agregarTexto(documento, impuesto, "tarifa", impuestoDeLinea.tarifa().toPlainString());
                XmlComprobanteUtil.agregarTexto(documento, impuesto, "baseImponible", XmlComprobanteUtil.formatearMonto(impuestoDeLinea.baseImponible()));
                XmlComprobanteUtil.agregarTexto(documento, impuesto, "valor", XmlComprobanteUtil.formatearMonto(impuestoDeLinea.valor()));
                impuestos.appendChild(impuesto);
            }
            detalle.appendChild(impuestos);
            detalles.appendChild(detalle);
        }
        return detalles;
    }
}
