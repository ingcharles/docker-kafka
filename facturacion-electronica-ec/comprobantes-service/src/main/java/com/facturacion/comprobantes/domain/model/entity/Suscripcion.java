package com.facturacion.comprobantes.domain.model.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.enums.PeriodicidadPlan;

/**
 * Un plan contratado por una empresa (o por uno de sus establecimientos). Copia la cantidad y el precio del plan al
 * contratarlo: cambiar el catálogo no altera lo ya vendido.
 */
public class Suscripcion {

    private UUID id;
    private String ruc;
    private String establecimiento;
    private String planCodigo;
    private String planDescripcion;
    private PeriodicidadPlan periodicidad;
    private Integer comprobantesIncluidos;
    private int consumidos;
    private BigDecimal precio;
    private String ivaCodigoPorcentaje;
    private BigDecimal total;
    private BigDecimal pagado = BigDecimal.ZERO;
    private EstadoSuscripcion estado = EstadoSuscripcion.PENDIENTE_PAGO;
    private LocalDate vigenteDesde;
    private LocalDate vigenteHasta;
    private String compradorRazonSocial;
    private String compradorDireccion;
    private String compradorCorreo;
    private UUID facturaId;
    private UUID creadoPor;
    private Instant creadoEn;
    private Instant actualizadoEn;

    public BigDecimal calcularSaldo() {
        return total.subtract(pagado);
    }

    /** Comprobantes que quedan; {@code null} si el plan no tiene tope. */
    public Integer calcularDisponibles() {
        return comprobantesIncluidos == null ? null : Math.max(comprobantesIncluidos - consumidos, 0);
    }

    /** Si vale para emitir desde ese establecimiento: las de toda la empresa no tienen uno propio. */
    public boolean cubre(String establecimientoEmision) {
        return establecimiento == null || establecimiento.equals(establecimientoEmision);
    }

    public boolean tieneCupo() {
        return comprobantesIncluidos == null || consumidos < comprobantesIncluidos;
    }

    public void registrarPago(BigDecimal aporte, Instant ahora) {
        pagado = pagado.add(aporte);
        actualizadoEn = ahora;
    }

    public void activar(LocalDate desde, Instant ahora) {
        estado = EstadoSuscripcion.ACTIVA;
        vigenteDesde = desde;
        vigenteHasta = periodicidad.calcularFin(desde);
        actualizadoEn = ahora;
    }

    /** Una renovación que todavía no empieza se trae a hoy porque el plan en curso se quedó sin cupo. */
    public void adelantar(LocalDate hoy, Instant ahora) {
        this.vigenteDesde = hoy;
        this.vigenteHasta = periodicidad.calcularFin(hoy);
        this.actualizadoEn = ahora;
    }

    public void anular(Instant ahora) {
        estado = EstadoSuscripcion.ANULADA;
        actualizadoEn = ahora;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getRuc() {
        return ruc;
    }

    public void setRuc(String ruc) {
        this.ruc = ruc;
    }

    public String getEstablecimiento() {
        return establecimiento;
    }

    public void setEstablecimiento(String establecimiento) {
        this.establecimiento = establecimiento;
    }

    public String getPlanCodigo() {
        return planCodigo;
    }

    public void setPlanCodigo(String planCodigo) {
        this.planCodigo = planCodigo;
    }

    public String getPlanDescripcion() {
        return planDescripcion;
    }

    public void setPlanDescripcion(String planDescripcion) {
        this.planDescripcion = planDescripcion;
    }

    public PeriodicidadPlan getPeriodicidad() {
        return periodicidad;
    }

    public void setPeriodicidad(PeriodicidadPlan periodicidad) {
        this.periodicidad = periodicidad;
    }

    public Integer getComprobantesIncluidos() {
        return comprobantesIncluidos;
    }

    public void setComprobantesIncluidos(Integer comprobantesIncluidos) {
        this.comprobantesIncluidos = comprobantesIncluidos;
    }

    public int getConsumidos() {
        return consumidos;
    }

    public void setConsumidos(int consumidos) {
        this.consumidos = consumidos;
    }

    public BigDecimal getPrecio() {
        return precio;
    }

    public void setPrecio(BigDecimal precio) {
        this.precio = precio;
    }

    public String getIvaCodigoPorcentaje() {
        return ivaCodigoPorcentaje;
    }

    public void setIvaCodigoPorcentaje(String ivaCodigoPorcentaje) {
        this.ivaCodigoPorcentaje = ivaCodigoPorcentaje;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public void setTotal(BigDecimal total) {
        this.total = total;
    }

    public BigDecimal getPagado() {
        return pagado;
    }

    public void setPagado(BigDecimal pagado) {
        this.pagado = pagado;
    }

    public EstadoSuscripcion getEstado() {
        return estado;
    }

    public void setEstado(EstadoSuscripcion estado) {
        this.estado = estado;
    }

    public LocalDate getVigenteDesde() {
        return vigenteDesde;
    }

    public void setVigenteDesde(LocalDate vigenteDesde) {
        this.vigenteDesde = vigenteDesde;
    }

    public LocalDate getVigenteHasta() {
        return vigenteHasta;
    }

    public void setVigenteHasta(LocalDate vigenteHasta) {
        this.vigenteHasta = vigenteHasta;
    }

    public String getCompradorRazonSocial() {
        return compradorRazonSocial;
    }

    public void setCompradorRazonSocial(String compradorRazonSocial) {
        this.compradorRazonSocial = compradorRazonSocial;
    }

    public String getCompradorDireccion() {
        return compradorDireccion;
    }

    public void setCompradorDireccion(String compradorDireccion) {
        this.compradorDireccion = compradorDireccion;
    }

    public String getCompradorCorreo() {
        return compradorCorreo;
    }

    public void setCompradorCorreo(String compradorCorreo) {
        this.compradorCorreo = compradorCorreo;
    }

    public UUID getFacturaId() {
        return facturaId;
    }

    public void setFacturaId(UUID facturaId) {
        this.facturaId = facturaId;
    }

    public UUID getCreadoPor() {
        return creadoPor;
    }

    public void setCreadoPor(UUID creadoPor) {
        this.creadoPor = creadoPor;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public void setCreadoEn(Instant creadoEn) {
        this.creadoEn = creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }
}
