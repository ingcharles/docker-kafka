package com.facturacion.comprobantes.infrastructure.persistence.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

@Entity
@Table(name = "cliente")
public class ClienteEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "empresa_ruc", nullable = false)
    public String empresaRuc;

    @Column(name = "tipo_identificacion", nullable = false)
    public String tipoIdentificacion;

    @Column(nullable = false)
    public String identificacion;

    @Column(name = "razon_social", nullable = false)
    public String razonSocial;

    @Column
    public String correo;

    @Column
    public String direccion;

    @Column
    public String telefono;

    @Column(nullable = false)
    public boolean activo;

    @Column(name = "creado_en", nullable = false)
    public Instant creadoEn;

    @Column(name = "actualizado_en", nullable = false)
    public Instant actualizadoEn;
}
