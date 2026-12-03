package com.facturacion.comprobantes.infrastructure.xml;


import jakarta.enterprise.context.ApplicationScoped;

import org.w3c.dom.Document;
import org.w3c.dom.Element;

import com.facturacion.commons.exception.ErrorInternoException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.DocumentoSustento;
import com.facturacion.comprobantes.domain.model.vo.Impuesto;
import com.facturacion.comprobantes.domain.model.vo.ImpuestoDocSustento;
import com.facturacion.comprobantes.domain.service.GeneradorXmlComprobante;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Genera el XML del Comprobante de Retención conforme a la ficha técnica
 * v2.0.0 del SRI — reestructura todo el documento bajo un wrapper
 * {@code docsSustento}/{@code docSustento} estilo ATS: cada documento
 * retenido trae su propio {@code impuestosDocSustento} (el impuesto del
 * documento sustento, no de la retención), sus {@code retenciones} y sus
 * {@code pagos} — ver {@link Comprobante#getDocumentosSustento()} /
 * {@code ComprobanteService.construirRetencion}. {@code infoCompRetencion}
 * suma el campo {@code parteRel} (obligatorio en esta versión, ver
 * {@link Comprobante#getParteRelacionada()}).
 */
@ApplicationScoped
public class GeneradorXmlRetencion implements GeneradorXmlComprobante {

    private static final String VERSION_XSD = "2.0.0";

    @Override
    public boolean esTipoSoportado(TipoComprobante tipo) {
        return TipoComprobante.RETENCION.equals(tipo);
    }

    @Override
    public String generar(Comprobante comprobante) {
        try {
            Document documento = XmlComprobanteUtil.crearDocumento();

            Element raiz = documento.createElement("comprobanteRetencion");
            raiz.setAttribute("id", "comprobante");
            raiz.setAttribute("version", VERSION_XSD);
            documento.appendChild(raiz);

            raiz.appendChild(construirInfoTributaria(documento, comprobante));
            raiz.appendChild(construirInfoCompRetencion(documento, comprobante));
            raiz.appendChild(construirDocsSustento(documento, comprobante));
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
        XmlComprobanteUtil.agregarTexto(documento, info, "codDoc", TipoComprobante.RETENCION.codigo());
        XmlComprobanteUtil.agregarTexto(documento, info, "estab", comprobante.getEstablecimiento());
        XmlComprobanteUtil.agregarTexto(documento, info, "ptoEmi", comprobante.getPuntoEmision());
        XmlComprobanteUtil.agregarTexto(documento, info, "secuencial", comprobante.getSecuencial());
        XmlComprobanteUtil.agregarTexto(documento, info, "dirMatriz", comprobante.getEmpresaDireccionMatriz());
        XmlComprobanteUtil.agregarAgenteYRegimen(documento, info, comprobante);
        return info;
    }

    private Element construirInfoCompRetencion(Document documento, Comprobante comprobante) {
        Element info = documento.createElement("infoCompRetencion");
        XmlComprobanteUtil.agregarTexto(documento, info, "fechaEmision",
            FechasSri.formatearFecha(comprobante.getFechaEmision()));
        XmlComprobanteUtil.agregarTexto(documento, info, "dirEstablecimiento", XmlComprobanteUtil.obtenerDireccionEstablecimiento(comprobante));
        if (comprobante.isEmpresaContribuyenteEspecial() && comprobante.getEmpresaNumeroContribuyenteEspecial() != null) {
            XmlComprobanteUtil.agregarTexto(documento, info, "contribuyenteEspecial", comprobante.getEmpresaNumeroContribuyenteEspecial());
        }
        XmlComprobanteUtil.agregarTexto(documento, info, "obligadoContabilidad", comprobante.isEmpresaObligadoContabilidad() ? "SI" : "NO");
        XmlComprobanteUtil.agregarTexto(documento, info, "tipoIdentificacionSujetoRetenido", comprobante.getCompradorTipoIdentificacion());
        XmlComprobanteUtil.agregarTexto(documento, info, "parteRel",
            comprobante.getParteRelacionada() == null ? "NO" : comprobante.getParteRelacionada());
        XmlComprobanteUtil.agregarTexto(documento, info, "razonSocialSujetoRetenido", comprobante.getCompradorRazonSocial());
        XmlComprobanteUtil.agregarTexto(documento, info, "identificacionSujetoRetenido", comprobante.getCompradorIdentificacion());
        XmlComprobanteUtil.agregarTexto(documento, info, "periodoFiscal", comprobante.getPeriodoFiscal());
        return info;
    }

    private Element construirDocsSustento(Document documento, Comprobante comprobante) {
        Element docsSustento = documento.createElement("docsSustento");
        for (DocumentoSustento documentoSustento : comprobante.getDocumentosSustento()) {
            Element docSustento = documento.createElement("docSustento");
            XmlComprobanteUtil.agregarTexto(documento, docSustento, "codSustento", documentoSustento.codSustento());
            XmlComprobanteUtil.agregarTexto(documento, docSustento, "codDocSustento", documentoSustento.docSustentoCodigo());
            XmlComprobanteUtil.agregarTexto(documento, docSustento, "numDocSustento", documentoSustento.docSustentoNumero());
            XmlComprobanteUtil.agregarTexto(documento, docSustento, "fechaEmisionDocSustento", documentoSustento.docSustentoFecha());
            XmlComprobanteUtil.agregarTexto(documento, docSustento, "pagoLocExt", documentoSustento.pagoLocExt());
            XmlComprobanteUtil.agregarTexto(documento, docSustento, "totalSinImpuestos",
                XmlComprobanteUtil.formatearMonto(documentoSustento.totalSinImpuestos()));
            XmlComprobanteUtil.agregarTexto(documento, docSustento, "importeTotal",
                XmlComprobanteUtil.formatearMonto(documentoSustento.importeTotal()));
            docSustento.appendChild(construirImpuestosDocSustento(documento, documentoSustento));
            docSustento.appendChild(construirRetenciones(documento, documentoSustento));
            docSustento.appendChild(XmlComprobanteUtil.construirPagos(documento, documentoSustento.pagos()));
            docsSustento.appendChild(docSustento);
        }
        return docsSustento;
    }

    private Element construirImpuestosDocSustento(Document documento, DocumentoSustento documentoSustento) {
        Element impuestosDocSustento = documento.createElement("impuestosDocSustento");
        for (ImpuestoDocSustento impuestoSustentado : documentoSustento.impuestos()) {
            Element impuesto = documento.createElement("impuestoDocSustento");
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "codImpuestoDocSustento", impuestoSustentado.codigo());
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "codigoPorcentaje", impuestoSustentado.codigoPorcentaje());
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "baseImponible", XmlComprobanteUtil.formatearMonto(impuestoSustentado.baseImponible()));
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "tarifa", impuestoSustentado.tarifa().toPlainString());
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "valorImpuesto", XmlComprobanteUtil.formatearMonto(impuestoSustentado.valor()));
            impuestosDocSustento.appendChild(impuesto);
        }
        return impuestosDocSustento;
    }

    private Element construirRetenciones(Document documento, DocumentoSustento documentoSustento) {
        Element retenciones = documento.createElement("retenciones");
        for (Impuesto impuestoRetenido : documentoSustento.retenciones()) {
            Element retencion = documento.createElement("retencion");
            XmlComprobanteUtil.agregarTexto(documento, retencion, "codigo", impuestoRetenido.codigo());
            XmlComprobanteUtil.agregarTexto(documento, retencion, "codigoRetencion", impuestoRetenido.codigoRetencion());
            XmlComprobanteUtil.agregarTexto(documento, retencion, "baseImponible", XmlComprobanteUtil.formatearMonto(impuestoRetenido.baseImponible()));
            XmlComprobanteUtil.agregarTexto(documento, retencion, "porcentajeRetener", impuestoRetenido.tarifa().toPlainString());
            XmlComprobanteUtil.agregarTexto(documento, retencion, "valorRetenido", XmlComprobanteUtil.formatearMonto(impuestoRetenido.valor()));
            retenciones.appendChild(retencion);
        }
        return retenciones;
    }
}
