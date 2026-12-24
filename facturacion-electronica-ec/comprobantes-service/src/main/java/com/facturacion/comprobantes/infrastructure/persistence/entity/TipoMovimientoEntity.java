package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tipos de movimiento del kárdex (enum TipoMovimientoKardex de inventario-service). */
@Entity
@Table(name = "tipo_movimiento")
public class TipoMovimientoEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;
}
