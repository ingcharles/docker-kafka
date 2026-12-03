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
 * Genera el XML de Nota de Débito conforme a la ficha técnica del SRI
 * (versión 1.0.0). A diferencia de Factura/Nota de Crédito no tiene
 * {@code <detalles>} de ítems — cada línea de {@link Comprobante#getDetalles()}
 * se reutiliza para guardar un {@code <motivo>} (descripción=razón,
 * precioTotalSinImpuesto=valor); el bloque {@code <impuestos>} de
 * encabezado se arma agrupando los impuestos de esas mismas líneas (ver
 * ComprobanteService.crearNotaDebito: solo la primera línea carga
 * impuestos, así {@link XmlComprobanteUtil#agruparImpuestos} reutiliza la
 * misma lógica de Factura sin cambios).
 */
@ApplicationScoped
public class GeneradorXmlNotaDebito implements GeneradorXmlComprobante {

    private static final String VERSION_XSD = "1.0.0";

    @Override
    public boolean esTipoSoportado(TipoComprobante tipo) {
        return TipoComprobante.NOTA_DEBITO.equals(tipo);
    }

    @Override
    public String generar(Comprobante comprobante) {
        try {
            Document documento = XmlComprobanteUtil.crearDocumento();

            Element raiz = documento.createElement("notaDebito");
            raiz.setAttribute("id", "comprobante");
            raiz.setAttribute("version", VERSION_XSD);
            documento.appendChild(raiz);

            raiz.appendChild(construirInfoTributaria(documento, comprobante));
            raiz.appendChild(construirInfoNotaDebito(documento, comprobante));
            raiz.appendChild(construirMotivos(documento, comprobante));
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
        XmlComprobanteUtil.agregarTexto(documento, info, "codDoc", TipoComprobante.NOTA_DEBITO.codigo());
        XmlComprobanteUtil.agregarTexto(documento, info, "estab", comprobante.getEstablecimiento());
        XmlComprobanteUtil.agregarTexto(documento, info, "ptoEmi", comprobante.getPuntoEmision());
        XmlComprobanteUtil.agregarTexto(documento, info, "secuencial", comprobante.getSecuencial());
        XmlComprobanteUtil.agregarTexto(documento, info, "dirMatriz", comprobante.getEmpresaDireccionMatriz());
        XmlComprobanteUtil.agregarAgenteYRegimen(documento, info, comprobante);
        return info;
    }

    private Element construirInfoNotaDebito(Document documento, Comprobante comprobante) {
        Element info = documento.createElement("infoNotaDebito");
        XmlComprobanteUtil.agregarTexto(documento, info, "fechaEmision",
            FechasSri.formatearFecha(comprobante.getFechaEmision()));
        XmlComprobanteUtil.agregarTexto(documento, info, "dirEstablecimiento", XmlComprobanteUtil.obtenerDireccionEstablecimiento(comprobante));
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
        info.appendChild(construirImpuestos(documento, comprobante));
        XmlComprobanteUtil.agregarTexto(documento, info, "valorTotal", XmlComprobanteUtil.formatearMonto(comprobante.getImporteTotal()));
        info.appendChild(XmlComprobanteUtil.construirPagos(documento, comprobante.getPagos()));
        return info;
    }

    private Element construirImpuestos(Document documento, Comprobante comprobante) {
        Element impuestos = documento.createElement("impuestos");
        for (var grupo : XmlComprobanteUtil.agruparImpuestos(comprobante).values()) {
            Impuesto primero = grupo.get(0);
            BigDecimal baseImponible = grupo.stream().map(Impuesto::baseImponible)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal valor = grupo.stream().map(Impuesto::valor).reduce(BigDecimal.ZERO, BigDecimal::add);

            Element impuesto = documento.createElement("impuesto");
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "codigo", primero.codigo());
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "codigoPorcentaje", primero.codigoPorcentaje());
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "tarifa", primero.tarifa().toPlainString());
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "baseImponible", XmlComprobanteUtil.formatearMonto(baseImponible));
            XmlComprobanteUtil.agregarTexto(documento, impuesto, "valor", XmlComprobanteUtil.formatearMonto(valor));
            impuestos.appendChild(impuesto);
        }
        return impuestos;
    }

    private Element construirMotivos(Document documento, Comprobante comprobante) {
        Element motivos = documento.createElement("motivos");
        for (DetalleComprobante detalleComprobante : comprobante.getDetalles()) {
            Element motivo = documento.createElement("motivo");
            XmlComprobanteUtil.agregarTexto(documento, motivo, "razon", detalleComprobante.getDescripcion());
            XmlComprobanteUtil.agregarTexto(documento, motivo, "valor", XmlComprobanteUtil.formatearMonto(detalleComprobante.calcularPrecioTotalSinImpuesto()));
            motivos.appendChild(motivo);
        }
        return motivos;
    }
}
