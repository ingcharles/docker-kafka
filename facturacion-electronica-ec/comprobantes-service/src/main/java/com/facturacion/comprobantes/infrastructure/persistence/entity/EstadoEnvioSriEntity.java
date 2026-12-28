package com.facturacion.comprobantes.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Estados del envío de un comprobante al SRI (enum EstadoEnvioSri del sri-conector), con el nombre que ve la persona. */
@Entity
@Table(name = "estado_envio_sri")
public class EstadoEnvioSriEntity extends CatalogoEntity {

    @Column
    public String codigo;

    @Column
    public String descripcion;
}
