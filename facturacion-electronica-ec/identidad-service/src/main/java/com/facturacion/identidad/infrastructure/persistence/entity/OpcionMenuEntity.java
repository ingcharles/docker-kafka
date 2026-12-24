package com.facturacion.identidad.infrastructure.persistence.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import io.quarkus.hibernate.reactive.panache.PanacheEntityBase;

/**
 * Nodo del árbol del menú (tabla {@code opcion_menu}). Con módulo, ruta y permiso es una pantalla; sin ellos es un
 * grupo (carpeta) identificado por su {@code codigo}. Todo nodo puede colgar de un grupo ({@code padreId}).
 */
@Entity
@Table(name = "opcion_menu")
public class OpcionMenuEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "padre_id")
    public UUID padreId;

    @Column
    public String codigo;

    @Column
    public String modulo;

    @Column
    public String ruta;

    @Column(nullable = false)
    public String etiqueta;

    @Column(nullable = false)
    public int orden;

    @Column
    public String permiso;

    @Column
    public String icono;

    @Column(name = "requiere_empresa", nullable = false)
    public boolean requiereEmpresa;
}
