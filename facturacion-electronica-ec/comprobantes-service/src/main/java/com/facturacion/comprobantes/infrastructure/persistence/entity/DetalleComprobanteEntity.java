package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

@Entity
@Table(name = "detalle_comprobante")
public class DetalleComprobanteEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "comprobante_id", nullable = false)
    public ComprobanteEntity comprobante;

    @Column(name = "item_id")
    public UUID itemId;

    @Column(name = "codigo_principal", nullable = false)
    public String codigoPrincipal;

    @Column(name = "codigo_auxiliar")
    public String codigoAuxiliar;

    @Column(nullable = false)
    public String descripcion;

    @Column(nullable = false)
    public BigDecimal cantidad;

    @Column(name = "precio_unitario", nullable = false)
    public BigDecimal precioUnitario;

    @Column(nullable = false)
    public BigDecimal descuento;

    @Column(name = "devuelve_inventario", nullable = false)
    public boolean devuelveInventario;

    @Column(name = "precio_sin_subsidio")
    public BigDecimal precioSinSubsidio;

    @Column(name = "precio_total_sin_impuesto", nullable = false)
    public BigDecimal precioTotalSinImpuesto;

    /** Detalles adicionales de la línea como arreglo JSON de {nombre, valor}. */
    @Column(name = "detalles_adicionales_json")
    public String detallesAdicionalesJson;

    /** Impuestos de esta línea (código, código de porcentaje, tarifa, base, valor), en su propia tabla. */
    @OneToMany(mappedBy = "detalle", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Fetch(FetchMode.SUBSELECT)
    @OrderBy("orden")
    public List<DetalleImpuestoEntity> impuestos = new ArrayList<>();

    /**
     * Solo para Guía de Remisión: id del {@link DestinatarioGuiaRemisionEntity}
     * al que pertenece esta línea. Se guarda como columna simple (no
     * {@code @ManyToOne}) porque nada en este servicio necesita navegar de
     * detalle -> destinatario como grafo de objetos, solo agrupar por id al
     * generar el XML (ver GeneradorXmlGuiaRemision).
     */
    @Column(name = "destinatario_id")
    public UUID destinatarioId;
}
