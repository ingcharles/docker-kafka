package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

import com.facturacion.comprobantes.domain.model.enums.RegimenRimpe;
import com.facturacion.comprobantes.domain.model.enums.TipoTarifa;

/**
 * Los catálogos del SRI (tablas propias de este servicio, ver ARQUITECTURA.md 7.6) tal como están
 * y evaluados A UNA FECHA — la de emisión del comprobante. Es inmutable y no toca la base: las
 * validaciones de {@code CatalogosValidador} y {@code PagosValidador} operan
 * sobre ella en memoria.
 * <p>
 * Convención de "catálogo cargado": los {@code hayXxx()} dicen si la tabla
 * tiene filas. Los catálogos que dependen de datos que la documentación del
 * proyecto no trae (códigos de Renta, codSustento) pueden estar vacíos; en
 * ese caso el validador solo comprueba el formato. Un registro aplica en la
 * fecha F si está activo y {@code desde <= F <= hasta (o sin hasta)}.
 */
public final class CatalogosSriAFecha {

    public record FormaPagoRow(String codigo, String descripcion, LocalDate desde, LocalDate hasta,
            boolean activo) {
    }

    public record ImpuestoRow(String codigo, String descripcion, boolean activo) {
    }

    public record TarifaRow(String impuestoCodigo, String codigoPorcentaje, String descripcion, BigDecimal tarifa,
            TipoTarifa tipoTarifa, LocalDate desde, LocalDate hasta, boolean activo) {

        /** Tarifa porcentual (ad valorem), la más común: IVA y la mayoría del ICE. */
        public TarifaRow(String impuestoCodigo, String codigoPorcentaje, String descripcion, BigDecimal tarifa,
                LocalDate desde, LocalDate hasta, boolean activo) {
            this(impuestoCodigo, codigoPorcentaje, descripcion, tarifa, TipoTarifa.PORCENTAJE, desde, hasta, activo);
        }
    }

    public record TipoIdentificacionRow(String codigo, String descripcion, boolean soloFactura, boolean activo) {
    }

    public record RetencionRow(String impuestoCodigo, String codigo, LocalDate desde, String descripcion,
            BigDecimal porcentaje, BigDecimal porcentajeMaximo, LocalDate hasta, boolean activo) {
    }

    public record SustentoRow(String codigo, String descripcion, boolean activo) {
    }

    public record RegimenRimpeRow(String codigo, String leyenda) {
    }

    private final LocalDate fecha;
    private final List<FormaPagoRow> formasPago;
    private final List<ImpuestoRow> impuestos;
    private final List<TarifaRow> tarifas;
    private final List<TipoIdentificacionRow> tiposIdentificacion;
    private final List<ImpuestoRow> impuestosRetencion;
    private final List<RetencionRow> retenciones;
    private final List<SustentoRow> sustentos;
    private final List<RegimenRimpeRow> regimenesRimpe;

    public CatalogosSriAFecha(LocalDate fecha, List<FormaPagoRow> formasPago, List<ImpuestoRow> impuestos,
            List<TarifaRow> tarifas, List<TipoIdentificacionRow> tiposIdentificacion,
            List<ImpuestoRow> impuestosRetencion, List<RetencionRow> retenciones, List<SustentoRow> sustentos) {
        this(fecha, formasPago, impuestos, tarifas, tiposIdentificacion, impuestosRetencion, retenciones, sustentos, List.of());
    }

    public CatalogosSriAFecha(LocalDate fecha, List<FormaPagoRow> formasPago, List<ImpuestoRow> impuestos,
            List<TarifaRow> tarifas, List<TipoIdentificacionRow> tiposIdentificacion, List<ImpuestoRow> impuestosRetencion,
            List<RetencionRow> retenciones, List<SustentoRow> sustentos, List<RegimenRimpeRow> regimenesRimpe) {
        this.fecha = fecha;
        this.formasPago = List.copyOf(formasPago);
        this.impuestos = List.copyOf(impuestos);
        this.tarifas = List.copyOf(tarifas);
        this.tiposIdentificacion = List.copyOf(tiposIdentificacion);
        this.impuestosRetencion = List.copyOf(impuestosRetencion);
        this.retenciones = List.copyOf(retenciones);
        this.sustentos = List.copyOf(sustentos);
        this.regimenesRimpe = List.copyOf(regimenesRimpe);
    }

    public LocalDate obtenerFecha() {
        return fecha;
    }

    private boolean esVigente(boolean activo, LocalDate desde, LocalDate hasta) {
        return activo && !desde.isAfter(fecha) && (hasta == null || !hasta.isBefore(fecha));
    }

    // ---- Tabla 24: formas de pago ----

    /** Códigos de forma de pago activos y vigentes a la fecha de emisión. */
    public Set<String> obtenerFormasPagoVigentes() {
        return formasPago.stream().filter(formaPago -> esVigente(formaPago.activo(), formaPago.desde(), formaPago.hasta()))
            .map(FormaPagoRow::codigo).collect(Collectors.toCollection(TreeSet::new));
    }

    /** Descripción para el RIDE; un código desconocido (dato histórico) se muestra como "FORMA DE PAGO xx". */
    public String obtenerDescripcionFormaPago(String codigo) {
        return formasPago.stream().filter(formaPago -> formaPago.codigo().equals(codigo)).map(FormaPagoRow::descripcion)
            .findFirst().orElse("FORMA DE PAGO " + codigo);
    }

    // ---- Tabla 16/17: impuestos y tarifas ----

    public boolean hayImpuestos() {
        return !impuestos.isEmpty();
    }

    public Set<String> obtenerCodigosImpuesto() {
        return impuestos.stream().filter(ImpuestoRow::activo).map(ImpuestoRow::codigo)
            .collect(Collectors.toCollection(TreeSet::new));
    }

    public boolean tieneImpuesto(String codigo) {
        return impuestos.stream().anyMatch(impuesto -> impuesto.activo() && impuesto.codigo().equals(codigo));
    }

    /** ¿Hay tarifas cargadas para este impuesto? (el ICE y el IRBPNR no las tienen: su tarifa viaja con el ítem/request) */
    public boolean hayTarifas(String impuestoCodigo) {
        return tarifas.stream().anyMatch(tarifa -> tarifa.impuestoCodigo().equals(impuestoCodigo));
    }

    public Set<String> obtenerCodigosPorcentaje(String impuestoCodigo) {
        return tarifas.stream().filter(tarifa -> tarifa.impuestoCodigo().equals(impuestoCodigo)
                && esVigente(tarifa.activo(), tarifa.desde(), tarifa.hasta()))
            .map(TarifaRow::codigoPorcentaje).collect(Collectors.toCollection(TreeSet::new));
    }

    public Optional<BigDecimal> obtenerTarifa(String impuestoCodigo, String codigoPorcentaje) {
        return obtenerTarifaVigente(impuestoCodigo, codigoPorcentaje, null).map(TarifaRow::tarifa);
    }

    /**
     * La fila de tarifa vigente a la fecha de emisión. Con {@code tipo} se pide una modalidad concreta (un código puede
     * tener porcentaje y específica a la vez, p. ej. el ICE 3031); sin él se prefiere el porcentaje.
     */
    public Optional<TarifaRow> obtenerTarifaVigente(String impuestoCodigo, String codigoPorcentaje, TipoTarifa tipo) {
        return tarifas.stream().filter(tarifa -> tarifa.impuestoCodigo().equals(impuestoCodigo)
                && tarifa.codigoPorcentaje().equals(codigoPorcentaje) && esVigente(tarifa.activo(), tarifa.desde(), tarifa.hasta())
                && (tipo == null || tipo.equals(tarifa.tipoTarifa())))
            .min(Comparator.comparing(TarifaRow::tipoTarifa));
    }

    /** Tipos de tarifa vigentes para un código de porcentaje (para el mensaje de error). */
    public Set<TipoTarifa> obtenerTiposTarifaVigentes(String impuestoCodigo, String codigoPorcentaje) {
        return tarifas.stream().filter(tarifa -> tarifa.impuestoCodigo().equals(impuestoCodigo)
                && tarifa.codigoPorcentaje().equals(codigoPorcentaje) && esVigente(tarifa.activo(), tarifa.desde(), tarifa.hasta()))
            .map(TarifaRow::tipoTarifa).collect(Collectors.toCollection(TreeSet::new));
    }

    // ---- Tabla 6: tipos de identificación ----

    public boolean hayTiposIdentificacion() {
        return !tiposIdentificacion.isEmpty();
    }

    public Set<String> obtenerCodigosTipoIdentificacion() {
        return tiposIdentificacion.stream().filter(TipoIdentificacionRow::activo)
            .map(TipoIdentificacionRow::codigo).collect(Collectors.toCollection(TreeSet::new));
    }

    public Optional<TipoIdentificacionRow> obtenerTipoIdentificacion(String codigo) {
        return tiposIdentificacion.stream().filter(tipoIdentificacion -> tipoIdentificacion.activo() && tipoIdentificacion.codigo().equals(codigo)).findFirst();
    }

    // ---- Tabla 19/20: impuestos a retener y códigos de retención ----

    public boolean hayImpuestosRetencion() {
        return !impuestosRetencion.isEmpty();
    }

    public boolean tieneImpuestoRetencion(String codigo) {
        return impuestosRetencion.stream().anyMatch(impuesto -> impuesto.activo() && impuesto.codigo().equals(codigo));
    }

    public Set<String> obtenerCodigosImpuestoRetencion() {
        return impuestosRetencion.stream().filter(ImpuestoRow::activo).map(ImpuestoRow::codigo)
            .collect(Collectors.toCollection(TreeSet::new));
    }

    public boolean hayRetenciones(String impuestoCodigo) {
        return retenciones.stream().anyMatch(retencion -> retencion.impuestoCodigo().equals(impuestoCodigo));
    }

    /** ¿Existe el código para ese impuesto en alguna vigencia (aunque hoy no aplique)? */
    public boolean tieneRetencion(String impuestoCodigo, String codigo) {
        return retenciones.stream().anyMatch(retencion -> retencion.impuestoCodigo().equals(impuestoCodigo)
            && retencion.codigo().equals(codigo));
    }

    public Optional<RetencionRow> obtenerRetencionVigente(String impuestoCodigo, String codigo) {
        return retenciones.stream().filter(retencion -> retencion.impuestoCodigo().equals(impuestoCodigo)
                && retencion.codigo().equals(codigo) && esVigente(retencion.activo(), retencion.desde(), retencion.hasta()))
            .findFirst();
    }

    public Set<String> obtenerCodigosRetencionVigentes(String impuestoCodigo) {
        return retenciones.stream().filter(retencion -> retencion.impuestoCodigo().equals(impuestoCodigo)
                && esVigente(retencion.activo(), retencion.desde(), retencion.hasta()))
            .map(RetencionRow::codigo).collect(Collectors.toCollection(TreeSet::new));
    }

    // ---- Anexo 22: régimen RIMPE ----

    /** La leyenda del régimen; vacío si la empresa no es RIMPE. Cada régimen admitido tiene su fila en el catálogo. */
    public Optional<String> obtenerLeyendaRimpe(RegimenRimpe regimen) {
        if (regimen == null) {
            return Optional.empty();
        }
        return Optional.of(regimenesRimpe.stream().filter(fila -> fila.codigo().equals(regimen.name())).map(RegimenRimpeRow::leyenda)
            .findFirst().orElseThrow(() -> new IllegalStateException("El catálogo regimen_rimpe no tiene " + regimen)));
    }

    // ---- codSustento ----

    public boolean haySustentos() {
        return !sustentos.isEmpty();
    }

    public boolean tieneSustento(String codigo) {
        return sustentos.stream().anyMatch(sustento -> sustento.activo() && sustento.codigo().equals(codigo));
    }

    public Set<String> obtenerCodigosSustento() {
        return sustentos.stream().filter(SustentoRow::activo).map(SustentoRow::codigo)
            .collect(Collectors.toCollection(TreeSet::new));
    }
}
