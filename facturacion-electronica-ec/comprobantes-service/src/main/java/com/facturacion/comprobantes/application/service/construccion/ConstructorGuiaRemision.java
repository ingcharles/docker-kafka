package com.facturacion.comprobantes.application.service.construccion;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.correo.ListaCorreos;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.dto.CrearGuiaRemisionRequest;
import com.facturacion.comprobantes.application.dto.DestinatarioGuiaRemisionRequest;
import com.facturacion.comprobantes.application.dto.DetalleGuiaRemisionRequest;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DestinatarioGuiaRemision;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha;
import com.facturacion.comprobantes.shared.error.CodigoError;

/** Arma una guía de remisión (ver {@link ConstructorComprobante}). */
@ApplicationScoped
public class ConstructorGuiaRemision implements ConstructorComprobante<CrearGuiaRemisionRequest> {

    /** Campo que se informa si el correo de un destinatario es inválido (el índice es la posición del destinatario). */
    private static final String CAMPO_CORREO_DE_UN_DESTINATARIO = "destinatarios[%d].correo";

    /** Campo que se informa si el conjunto de correos de todos los destinatarios excede el máximo. */
    private static final String CAMPO_CORREO_DE_LOS_DESTINATARIOS = "destinatarios.correo";

    private final ConstructorComun comun;

    @Inject
    public ConstructorGuiaRemision(ConstructorComun comun) {
        this.comun = comun;
    }

    @Override
    public Uni<Comprobante> construir(CrearGuiaRemisionRequest request, long secuencial, CatalogosSriAFecha catalogos) {
        Instant ahora = Instant.now();
        validarInicioDelTransporte(request, ahora);
        validarFinDelTransporte(request);
        Comprobante comprobante = comun.armarEncabezado(request.getEmpresa(), TipoComprobante.GUIA_REMISION, secuencial,
            ahora);

        List<DestinatarioGuiaRemision> destinatarios = new ArrayList<>();
        List<DetalleComprobante> detalles = new ArrayList<>();
        for (int posicion = 0; posicion < request.getDestinatarios().size(); posicion++) {
            DestinatarioGuiaRemisionRequest destinoRequest = request.getDestinatarios().get(posicion);
            DestinatarioGuiaRemision destinatario = new DestinatarioGuiaRemision();
            destinatario.setId(UuidV7.generar());
            destinatario.setIdentificacion(destinoRequest.getIdentificacion());
            destinatario.setRazonSocial(destinoRequest.getRazonSocial());
            destinatario.setDireccion(destinoRequest.getDireccion());
            destinatario.setMotivoTraslado(destinoRequest.getMotivoTraslado());
            destinatario.setDocAduaneroUnico(destinoRequest.getDocAduaneroUnico());
            destinatario.setCodEstabDestino(destinoRequest.getCodEstabDestino());
            destinatario.setRuta(destinoRequest.getRuta());
            destinatario.setCorreo(comun.armarCorreos(destinoRequest.getCorreo(),
                String.format(CAMPO_CORREO_DE_UN_DESTINATARIO, posicion)));
            destinatario.setCodDocSustento(destinoRequest.getCodDocSustento());
            destinatario.setNumDocSustento(destinoRequest.getNumDocSustento());
            destinatario.setNumAutDocSustento(destinoRequest.getNumAutDocSustento());
            destinatario.setFechaEmisionDocSustento(convertirFechaDocSustento(destinoRequest));
            destinatarios.add(destinatario);

            for (DetalleGuiaRemisionRequest detalleRequest : destinoRequest.getDetalles()) {
                DetalleComprobante detalle = new DetalleComprobante();
                detalle.setId(UuidV7.generar());
                detalle.setItemId(detalleRequest.getItemId());
                detalle.setCodigoPrincipal(detalleRequest.getCodigoPrincipal());
                detalle.setDescripcion(detalleRequest.getDescripcion());
                detalle.setCantidad(detalleRequest.getCantidad());
                detalle.setPrecioUnitario(BigDecimal.ZERO);
                detalle.setDescuento(BigDecimal.ZERO);
                detalle.setImpuestos(List.of());
                detalle.setDestinatarioId(destinatario.getId());
                detalles.add(detalle);
            }
        }

        comprobante.setDestinatarios(destinatarios);
        comprobante.setDetalles(detalles);
        comprobante.setSubtotalSinImpuestos(BigDecimal.ZERO);
        comprobante.setTotalDescuento(BigDecimal.ZERO);
        comprobante.setImporteTotal(BigDecimal.ZERO);
        comprobante.setMoneda("DOLAR");
        comprobante.setDirPartida(request.getDirPartida());
        comprobante.setTransportistaRazonSocial(request.getTransportistaRazonSocial());
        comprobante.setTransportistaTipoIdentificacion(request.getTransportistaTipoIdentificacion());
        comprobante.setTransportistaRuc(request.getTransportistaRuc());
        comprobante.setFechaIniTransporte(comun.convertirFecha(request.getFechaIniTransporte()));
        comprobante.setFechaFinTransporte(comun.convertirFecha(request.getFechaFinTransporte()));
        comprobante.setPlaca(request.getPlaca());
        comprobante.setCamposAdicionales(comun.armarCamposAdicionales(request.getCampoAdicional()));
        comprobante.setCompradorCorreo(armarCorreoDelComprobante(destinatarios));
        return Uni.createFrom().item(comprobante);
    }

    /**
     * El receptor de una guía es el destinatario (Ficha Técnica del SRI, numeral 5): cada uno guarda su correo y el comprobante
     * lleva los de todos, sin repetir, porque la notificación manda un solo mensaje a ese campo. Los correos de cada destinatario ya
     * están validados y normalizados; aquí solo se junta el conjunto y se respeta el máximo por comprobante. {@code null} si
     * ningún destinatario trae correo.
     */
    private String armarCorreoDelComprobante(List<DestinatarioGuiaRemision> destinatarios) {
        Map<String, String> correosPorMinuscula = new LinkedHashMap<>();
        for (DestinatarioGuiaRemision destinatario : destinatarios) {
            for (String correo : ListaCorreos.separar(destinatario.getCorreo())) {
                correosPorMinuscula.putIfAbsent(correo.toLowerCase(Locale.ROOT), correo);
            }
        }
        return comun.armarCorreos(ListaCorreos.unir(List.copyOf(correosPorMinuscula.values())),
            CAMPO_CORREO_DE_LOS_DESTINATARIOS);
    }

    private Instant convertirFechaDocSustento(DestinatarioGuiaRemisionRequest destinatario) {
        Instant fecha = comun.convertirFecha(destinatario.getFechaEmisionDocSustento());
        if (fecha != null) {
            comun.exigirDocSustentoNoFuturo(FechasSri.convertirAFecha(fecha));
        }
        return fecha;
    }

    private void validarFinDelTransporte(CrearGuiaRemisionRequest request) {
        Instant inicio = comun.convertirFecha(request.getFechaIniTransporte());
        Instant fin = comun.convertirFecha(request.getFechaFinTransporte());
        if (fin != null && fin.isBefore(inicio)) {
            throw new ErrorNegocioException(CodigoError.GUIA_FIN_TRANSPORTE_ANTES_DEL_INICIO,
                FechasSri.formatearFecha(FechasSri.convertirAFecha(fin)),
                FechasSri.formatearFecha(FechasSri.convertirAFecha(inicio)));
        }
    }

    /**
     * El SRI toma la fecha de inicio del transporte como la fecha de emisión de la guía y la compara con la de la clave
     * de acceso: si no es la misma, la rechaza en la recepción. Se avisa aquí, antes de gastar un secuencial.
     */
    private void validarInicioDelTransporte(CrearGuiaRemisionRequest request, Instant ahora) {
        LocalDate emision = FechasSri.convertirAFecha(ahora);
        LocalDate inicio = FechasSri.convertirAFecha(comun.convertirFecha(request.getFechaIniTransporte()));
        if (!emision.equals(inicio)) {
            throw new ErrorNegocioException(CodigoError.GUIA_INICIO_TRANSPORTE_NO_ES_LA_EMISION,
                FechasSri.formatearFecha(inicio), FechasSri.formatearFecha(emision));
        }
    }
}
