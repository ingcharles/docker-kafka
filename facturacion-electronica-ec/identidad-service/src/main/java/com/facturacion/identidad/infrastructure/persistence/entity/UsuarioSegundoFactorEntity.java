package com.facturacion.identidad.infrastructure.persistence.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

@Entity
@Table(name = "usuario_segundo_factor")
public class UsuarioSegundoFactorEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "usuario_id", nullable = false, unique = true)
    public UUID usuarioId;

    @Column(name = "secreto_cifrado")
    public byte[] secretoCifrado;

    @Column(nullable = false)
    public boolean activo;

    @Column(name = "ultimo_paso")
    public Long ultimoPaso;

    @Column(name = "desafio_huella", unique = true)
    public String desafioHuella;

    @Column(name = "desafio_vence_en")
    public Instant desafioVenceEn;

    @Column(name = "creado_en", nullable = false)
    public Instant creadoEn;

    @Column(name = "actualizado_en", nullable = false)
    public Instant actualizadoEn;
}
