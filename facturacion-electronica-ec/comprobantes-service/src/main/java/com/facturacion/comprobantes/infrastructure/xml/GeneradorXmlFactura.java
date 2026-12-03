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

/**
 * Genera el XML de Factura conforme al Anexo 1/3 de la ficha técnica del SRI
 * (declarado como versión 2.1.0, la última disponible — ver
 * {@code xsd/factura_V2.1.0.xsd} y {@code XsdValidador}). Los campos nuevos
 * de 1.1.0/2.x (reembolso, rubros de terceros, subsidios, comercio exterior)
 * son todos opcionales en el XSD; esta versión de referencia solo implementa
 * el subconjunto obligatorio + los ya wireados (ver ARQUITECTURA.md) —
 * omitirlos no invalida el XML contra el esquema 2.1.0.
 */
@ApplicationScoped
public class GeneradorXmlFactura implements GeneradorXmlComprobante {

    private static final String VERSION_XSD = "2.1.0";

    @Override
    public boolean esTipoSoportado(TipoComprobante tipo) {
        return TipoComprobante.FACTURA.equals(tipo);
    }

    @Override
    public String generar(Comprobante comprobante) {
        try {
            Document documento = XmlComprobanteUtil.crearDocumento();

            Element factura = documento.createElement("factura");
            factura.setAttribute("id", "comprobante");
            factura.setAttribute("version", VERSION_XSD);
            documento.appendChild(factura);

            factura.appendChild(construirInfoTributaria(documento, comprobante));
            factura.appendChild(construirInfoFactura(documento, comprobante));
            factura.appendChild(construirDetalles(documento, comprobante));
            // infoAdicional: granContribuyente (si aplica) + campoAdicional del
            // request — el tag completo es opcional y se omite si no hay nada.
            Element infoAdicional = XmlComprobanteUtil.construirInfoAdicional(documento, comprobante);
            if (infoAdicional != null) {
                factura.appendChild(infoAdicional);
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
        XmlComprobanteUtil.agregarTexto(documento, info, "codDoc", TipoComprobante.FACTURA.codigo());
        XmlComprobanteUtil.agregarTexto(documento, info, "estab", comprobante.getEstablecimiento());
        XmlComprobanteUtil.agregarTexto(documento, info, "ptoEmi", comprobante.getPuntoEmision());
        XmlComprobanteUtil.agregarTexto(documento, info, "secuencial", comprobante.getSecuencial());
        XmlComprobanteUtil.agregarTexto(documento, info, "dirMatriz", comprobante.getEmpresaDireccionMatriz());
        XmlComprobanteUtil.agregarAgenteYRegimen(documento, info, comprobante);
        return info;
    }

    private Element construirInfoFactura(Document documento, Comprobante comprobante) {
        Element info = documento.createElement("infoFactura");
        XmlComprobanteUtil.agregarTexto(documento, info, "fechaEmision",
            FechasSri.formatearFecha(comprobante.getFechaEmision()));
        if (comprobante.isEmpresaContribuyenteEspecial() && comprobante.getEmpresaNumeroContribuyenteEspecial() != null) {
            XmlComprobanteUtil.agregarTexto(documento, info, "contribuyenteEspecial", comprobante.getEmpresaNumeroContribuyenteEspecial());
        }
        XmlComprobanteUtil.agregarTexto(documento, info, "obligadoContabilidad", comprobante.isEmpresaObligadoContabilidad() ? "SI" : "NO");
        XmlComprobanteUtil.agregarTexto(documento, info, "tipoIdentificacionComprador", comprobante.getCompradorTipoIdentificacion());
        XmlComprobanteUtil.agregarTexto(documento, info, "razonSocialComprador", comprobante.getCompradorRazonSocial());
        XmlComprobanteUtil.agregarTexto(documento, info, "identificacionComprador", comprobante.getCompradorIdentificacion());
        if (comprobante.getCompradorDireccion() != null && !comprobante.getCompradorDireccion().isBlank()) {
            XmlComprobanteUtil.agregarTexto(documento, info, "direccionComprador", comprobante.getCompradorDireccion());
        }
        XmlComprobanteUtil.agregarTexto(documento, info, "totalSinImpuestos", XmlComprobanteUtil.formatearMonto(comprobante.getSubtotalSinImpuestos()));
        XmlComprobanteUtil.agregarTexto(documento, info, "totalDescuento", XmlComprobanteUtil.formatearMonto(comprobante.getTotalDescuento()));
        info.appendChild(construirTotalConImpuestos(documento, comprobante));
        XmlComprobanteUtil.agregarTexto(documento, info, "propina", "0.00");
        XmlComprobanteUtil.agregarTexto(documento, info, "importeTotal", XmlComprobanteUtil.formatearMonto(comprobante.getImporteTotal()));
        XmlComprobanteUtil.agregarTexto(documento, info, "moneda", comprobante.getMoneda());
        if (comprobante.getPlaca() != null) {
            // Anexos 12 y 25: entre moneda y pagos.
            XmlComprobanteUtil.agregarTexto(documento, info, "placa", comprobante.getPlaca());
        }
        info.appendChild(XmlComprobanteUtil.construirPagos(documento, comprobante.getPagos()));
        return info;
    }

    /** Consolida los impuestos de todas las líneas de detalle, agrupados por código+código de porcentaje. */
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

    private Element construirDetalles(Document documento, Comprobante comprobante) {
        Element detalles = documento.createElement("detalles");
        for (DetalleComprobante detalleComprobante : comprobante.getDetalles()) {
            detalles.appendChild(XmlComprobanteUtil.construirDetalle(documento, detalleComprobante));
        }
        return detalles;
    }
}
