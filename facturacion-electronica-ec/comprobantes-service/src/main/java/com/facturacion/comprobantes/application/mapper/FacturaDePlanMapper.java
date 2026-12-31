package com.facturacion.comprobantes.application.mapper;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

import jakarta.enterprise.context.ApplicationScoped;

import com.facturacion.comprobantes.application.dto.CrearFacturaRequest;
import com.facturacion.comprobantes.application.dto.DetalleComprobanteRequest;
import com.facturacion.comprobantes.application.dto.EmpresaRequest;
import com.facturacion.comprobantes.application.dto.ImpuestoRequest;
import com.facturacion.comprobantes.application.dto.PagoRequest;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.enums.ImpuestoSri;
import com.facturacion.comprobantes.domain.model.enums.TipoIdentificacionSri;

/** La factura con la que la plataforma cobra una suscripción: una línea por el plan, a la empresa que lo contrató. */
@ApplicationScoped
public class FacturaDePlanMapper {

    /** Sin fechas: una renovación puede adelantarse y la factura ya emitida no cambia. */
    private static final String DESCRIPCION = "%s: plan %s de comprobantes electrónicos";

    public CrearFacturaRequest toRequest(Suscripcion suscripcion, EmpresaRequest emisor, String formaPago) {
        CrearFacturaRequest factura = new CrearFacturaRequest();
        factura.setEmpresa(emisor);
        factura.setCompradorTipoIdentificacion(TipoIdentificacionSri.RUC.codigo());
        factura.setCompradorIdentificacion(suscripcion.getRuc());
        factura.setCompradorRazonSocial(suscripcion.getCompradorRazonSocial());
        factura.setCompradorDireccion(suscripcion.getCompradorDireccion());
        factura.setCompradorCorreo(suscripcion.getCompradorCorreo());
        factura.setDetalles(List.of(armarDetalle(suscripcion)));
        PagoRequest pago = new PagoRequest();
        pago.setFormaPago(formaPago);
        pago.setTotal(suscripcion.getTotal());
        factura.setPagos(List.of(pago));
        return factura;
    }

    private static DetalleComprobanteRequest armarDetalle(Suscripcion suscripcion) {
        ImpuestoRequest iva = new ImpuestoRequest();
        iva.setCodigo(ImpuestoSri.IVA.codigo());
        iva.setCodigoPorcentaje(suscripcion.getIvaCodigoPorcentaje());
        DetalleComprobanteRequest detalle = new DetalleComprobanteRequest();
        detalle.setCodigoPrincipal(suscripcion.getPlanCodigo());
        detalle.setDescripcion(DESCRIPCION.formatted(suscripcion.getPlanDescripcion(),
            suscripcion.getPeriodicidad().name().toLowerCase(Locale.ROOT)));
        detalle.setCantidad(BigDecimal.ONE);
        detalle.setPrecioUnitario(suscripcion.getPrecio());
        detalle.setImpuestos(List.of(iva));
        return detalle;
    }
}
