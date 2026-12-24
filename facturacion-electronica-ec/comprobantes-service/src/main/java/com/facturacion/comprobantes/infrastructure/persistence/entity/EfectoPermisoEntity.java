package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Efectos de una excepción de permiso por persona (enum EfectoPermiso de identidad-service). */
@Entity
@Table(name = "efecto_permiso")
public class EfectoPermisoEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;
}
