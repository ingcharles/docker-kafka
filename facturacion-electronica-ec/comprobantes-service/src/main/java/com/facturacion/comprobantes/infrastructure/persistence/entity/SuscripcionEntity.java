package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.enums.PeriodicidadPlan;

@Entity
@Table(name = "suscripcion")
public class SuscripcionEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(nullable = false)
    public String ruc;

    @Column
    public String establecimiento;

    @Column(name = "plan_codigo", nullable = false)
    public String planCodigo;

    @Column(name = "plan_descripcion", nullable = false)
    public String planDescripcion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public PeriodicidadPlan periodicidad;

    @Column(name = "comprobantes_incluidos")
    public Integer comprobantesIncluidos;

    @Column(nullable = false)
    public int consumidos;

    @Column(nullable = false)
    public BigDecimal precio;

    @Column(name = "iva_codigo_porcentaje", nullable = false)
    public String ivaCodigoPorcentaje;

    @Column(nullable = false)
    public BigDecimal total;

    @Column(nullable = false)
    public BigDecimal pagado;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public EstadoSuscripcion estado;

    @Column(name = "vigente_desde")
    public LocalDate vigenteDesde;

    @Column(name = "vigente_hasta")
    public LocalDate vigenteHasta;

    @Column(name = "comprador_razon_social", nullable = false)
    public String compradorRazonSocial;

    @Column(name = "comprador_direccion")
    public String compradorDireccion;

    @Column(name = "comprador_correo")
    public String compradorCorreo;

    @Column(name = "factura_id")
    public UUID facturaId;

    @Column(name = "creado_por")
    public UUID creadoPor;

    @Column(name = "creado_en", nullable = false)
    public Instant creadoEn;

    @Column(name = "actualizado_en", nullable = false)
    public Instant actualizadoEn;
}
