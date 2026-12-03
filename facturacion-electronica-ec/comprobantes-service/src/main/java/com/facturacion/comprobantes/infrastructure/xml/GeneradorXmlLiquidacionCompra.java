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
 * Genera el XML de Liquidación de Compra conforme a la ficha técnica del
 * SRI (versión 1.1.0, la última disponible — ver {@code xsd/LiquidacionCompra_V1.1.0.xsd}).
 * Mismo shape que Factura (detalle/impuestos/totales)
 * — la única diferencia real es que la contraparte es un "proveedor", no un
 * "comprador" (quien emite es el comprador, ante la imposibilidad del
 * proveedor de emitir su propio comprobante de venta). No incluye el
 * bloque opcional de reembolso (codDocReembolso) — fuera del alcance de
 * esta versión de referencia, igual que Factura 1.1.0/2.x, ver ARQUITECTURA.md.
 */
@ApplicationScoped
public class GeneradorXmlLiquidacionCompra implements GeneradorXmlComprobante {

    private static final String VERSION_XSD = "1.1.0";

    @Override
    public boolean esTipoSoportado(TipoComprobante tipo) {
        return TipoComprobante.LIQUIDACION_COMPRA.equals(tipo);
    }

    @Override
    public String generar(Comprobante comprobante) {
        try {
            Document documento = XmlComprobanteUtil.crearDocumento();

            Element raiz = documento.createElement("liquidacionCompra");
            raiz.setAttribute("id", "comprobante");
            raiz.setAttribute("version", VERSION_XSD);
            documento.appendChild(raiz);

            raiz.appendChild(construirInfoTributaria(documento, comprobante));
            raiz.appendChild(construirInfoLiquidacionCompra(documento, comprobante));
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
        XmlComprobanteUtil.agregarTexto(documento, info, "codDoc", TipoComprobante.LIQUIDACION_COMPRA.codigo());
        XmlComprobanteUtil.agregarTexto(documento, info, "estab", comprobante.getEstablecimiento());
        XmlComprobanteUtil.agregarTexto(documento, info, "ptoEmi", comprobante.getPuntoEmision());
        XmlComprobanteUtil.agregarTexto(documento, info, "secuencial", comprobante.getSecuencial());
        XmlComprobanteUtil.agregarTexto(documento, info, "dirMatriz", comprobante.getEmpresaDireccionMatriz());
        XmlComprobanteUtil.agregarAgenteYRegimen(documento, info, comprobante);
        return info;
    }

    private Element construirInfoLiquidacionCompra(Document documento, Comprobante comprobante) {
        Element info = documento.createElement("infoLiquidacionCompra");
        XmlComprobanteUtil.agregarTexto(documento, info, "fechaEmision",
            FechasSri.formatearFecha(comprobante.getFechaEmision()));
        XmlComprobanteUtil.agregarTexto(documento, info, "dirEstablecimiento", XmlComprobanteUtil.obtenerDireccionEstablecimiento(comprobante));
        if (comprobante.isEmpresaContribuyenteEspecial() && comprobante.getEmpresaNumeroContribuyenteEspecial() != null) {
            XmlComprobanteUtil.agregarTexto(documento, info, "contribuyenteEspecial", comprobante.getEmpresaNumeroContribuyenteEspecial());
        }
        XmlComprobanteUtil.agregarTexto(documento, info, "obligadoContabilidad", comprobante.isEmpresaObligadoContabilidad() ? "SI" : "NO");
        XmlComprobanteUtil.agregarTexto(documento, info, "tipoIdentificacionProveedor", comprobante.getCompradorTipoIdentificacion());
        XmlComprobanteUtil.agregarTexto(documento, info, "razonSocialProveedor", comprobante.getCompradorRazonSocial());
        XmlComprobanteUtil.agregarTexto(documento, info, "identificacionProveedor", comprobante.getCompradorIdentificacion());
        if (comprobante.getCompradorDireccion() != null && !comprobante.getCompradorDireccion().isBlank()) {
            XmlComprobanteUtil.agregarTexto(documento, info, "direccionProveedor", comprobante.getCompradorDireccion());
        }
        XmlComprobanteUtil.agregarTexto(documento, info, "totalSinImpuestos", XmlComprobanteUtil.formatearMonto(comprobante.getSubtotalSinImpuestos()));
        XmlComprobanteUtil.agregarTexto(documento, info, "totalDescuento", XmlComprobanteUtil.formatearMonto(comprobante.getTotalDescuento()));
        info.appendChild(construirTotalConImpuestos(documento, comprobante));
        XmlComprobanteUtil.agregarTexto(documento, info, "importeTotal", XmlComprobanteUtil.formatearMonto(comprobante.getImporteTotal()));
        XmlComprobanteUtil.agregarTexto(documento, info, "moneda", comprobante.getMoneda());
        info.appendChild(XmlComprobanteUtil.construirPagos(documento, comprobante.getPagos()));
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

    private Element construirDetalles(Document documento, Comprobante comprobante) {
        Element detalles = documento.createElement("detalles");
        for (DetalleComprobante detalleComprobante : comprobante.getDetalles()) {
            detalles.appendChild(XmlComprobanteUtil.construirDetalle(documento, detalleComprobante));
        }
        return detalles;
    }
}
