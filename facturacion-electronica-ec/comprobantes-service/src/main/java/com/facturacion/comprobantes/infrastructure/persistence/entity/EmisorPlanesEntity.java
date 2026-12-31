package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

@Entity
@Table(name = "emisor_planes")
public class EmisorPlanesEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    /** Siempre true: con su índice único la tabla no admite una segunda fila. */
    @Column(nullable = false)
    public boolean unica;

    @Column(nullable = false)
    public String ruc;

    @Column(name = "razon_social", nullable = false)
    public String razonSocial;

    @Column(name = "nombre_comercial")
    public String nombreComercial;

    @Column(name = "direccion_matriz", nullable = false)
    public String direccionMatriz;

    @Column(name = "direccion_establecimiento")
    public String direccionEstablecimiento;

    @Column(name = "obligado_contabilidad", nullable = false)
    public boolean obligadoContabilidad;

    @Column(name = "contribuyente_especial", nullable = false)
    public boolean contribuyenteEspecial;

    @Column(name = "numero_contribuyente_especial")
    public String numeroContribuyenteEspecial;

    @Column(name = "es_gran_contribuyente", nullable = false)
    public boolean esGranContribuyente;

    @Column(name = "numero_resolucion_gran_contribuyente")
    public String numeroResolucionGranContribuyente;

    @Column(name = "agente_retencion")
    public String agenteRetencion;

    @Column(name = "regimen_rimpe")
    public String regimenRimpe;

    @Column(nullable = false)
    public String ambiente;

    @Column(nullable = false)
    public String establecimiento;

    @Column(name = "punto_emision", nullable = false)
    public String puntoEmision;

    @Column(name = "actualizado_por")
    public UUID actualizadoPor;

    @Column(name = "actualizado_en", nullable = false)
    public Instant actualizadoEn;
}
