package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tabla 6: tipos de identificación; {@code soloFactura} los limita a la factura. */
@Entity
@Table(name = "tipo_identificacion")
public class TipoIdentificacionEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;

    @Column(name = "solo_factura")
    public boolean soloFactura;

    @Column
    public boolean predeterminado;
}
