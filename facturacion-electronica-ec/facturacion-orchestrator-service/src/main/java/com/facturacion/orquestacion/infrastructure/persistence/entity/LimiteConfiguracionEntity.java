package com.facturacion.orquestacion.infrastructure.persistence.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/** Límite de una operación para una empresa, o para todas con el ruc {@code *} ({@code limite_configuracion}). */
@Entity
@Table(name = "limite_configuracion")
public class LimiteConfiguracionEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(nullable = false)
    public String ruc;

    @Column(nullable = false)
    public String operacion;

    @Column(name = "maximo_usuario", nullable = false)
    public int maximoUsuario;

    @Column(name = "maximo_empresa", nullable = false)
    public int maximoEmpresa;

    @Column(name = "ventana_segundos", nullable = false)
    public int ventanaSegundos;
}
